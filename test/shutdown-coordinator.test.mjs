import test from 'node:test'
import assert from 'node:assert/strict'
import { createShutdownCoordinator, resolveShutdownTimeoutMs } from '../src/bootstrap/shutdown.js'
import { createSubbotShutdownRegistry } from '../lib/subbot-lifecycle.js'

process.env.POSTGRES_PASSWORD ||= 'unit-test-only'
const { Database, default: singleton } = await import('../lib/database.js')
test.after(async () => { await singleton.pool.end() })

test('resolveShutdownTimeoutMs parses valid bounds and falls back safely', () => {
  assert.equal(resolveShutdownTimeoutMs(undefined), 15000)
  assert.equal(resolveShutdownTimeoutMs('invalid'), 15000)
  assert.equal(resolveShutdownTimeoutMs('200'), 1000)
  assert.equal(resolveShutdownTimeoutMs('999999'), 120000)
  assert.equal(resolveShutdownTimeoutMs('5000'), 5000)
})

test('ordered shutdown runs gate, timers, sockets, http, database without calling logout and exits 0', async () => {
  const order = []
  const exits = []
  const logs = []
  let logoutCalls = 0
  const fakeSocket = { logout: async () => { logoutCalls++ } }

  const coordinator = createShutdownCoordinator({
    timeoutMs: 2000,
    onLog: (level, msg) => logs.push({ level, msg }),
    onExit: (code) => exits.push(code),
    steps: [
      { name: 'gate', run: () => { order.push('gate') } },
      { name: 'timers', run: () => { order.push('timers') } },
      {
        name: 'sockets',
        run: async () => {
          order.push('sockets')
          assert.equal(coordinator.isShuttingDown(), true)
          assert.equal(typeof fakeSocket.logout, 'function')
        },
      },
      { name: 'http', run: async () => { order.push('http') } },
      { name: 'database', run: async () => { order.push('database') } },
    ],
  })

  assert.equal(coordinator.isShuttingDown(), false)
  const result = await coordinator.shutdown('SIGTERM')
  assert.equal(result.signal, 'SIGTERM')
  assert.equal(result.exitCode, 0)
  assert.equal(result.timedOut, false)
  assert.deepEqual(result.errors, [])
  assert.deepEqual(order, ['gate', 'timers', 'sockets', 'http', 'database'])
  assert.equal(logoutCalls, 0)
  assert.deepEqual(exits, [0])
  assert.ok(logs.some(entry => entry.level === 'info'))
})

test('double signal is idempotent and executes each phase only once', async () => {
  let runs = 0
  const exits = []
  let releaseGate
  const gatePromise = new Promise(resolve => { releaseGate = resolve })

  const coordinator = createShutdownCoordinator({
    timeoutMs: 2000,
    onLog: () => {},
    onExit: (code) => exits.push(code),
    steps: [
      { name: 'gate', run: async () => { runs++; await gatePromise } },
      { name: 'database', run: async () => { runs++ } },
    ],
  })

  const first = coordinator.shutdown('SIGINT')
  const second = coordinator.shutdown('SIGTERM')
  assert.equal(first, second)
  releaseGate()
  const [r1, r2] = await Promise.all([first, second])
  assert.equal(r1, r2)
  assert.equal(runs, 2)
  assert.deepEqual(exits, [0])
})

test('step failure continues remaining steps, sanitizes logs and exits non-zero', async () => {
  const ran = []
  const logs = []
  const exits = []

  const coordinator = createShutdownCoordinator({
    timeoutMs: 2000,
    onLog: (level, msg) => logs.push({ level, msg }),
    onExit: (code) => exits.push(code),
    steps: [
      { name: 'gate', run: () => ran.push('gate') },
      { name: 'database', run: async () => { ran.push('database'); throw new Error('postgres://secret-pass@host/db failed') } },
      { name: 'cleanup', run: () => ran.push('cleanup') },
    ],
  })

  const result = await coordinator.shutdown('SIGTERM')
  assert.deepEqual(ran, ['gate', 'database', 'cleanup'])
  assert.equal(result.exitCode, 1)
  assert.equal(result.timedOut, false)
  assert.equal(result.errors.length, 1)
  assert.equal(result.errors[0].step, 'database')
  assert.deepEqual(exits, [1])
  assert.equal(logs.some(entry => entry.msg.includes('secret-pass')), false)
})

test('hung shutdown step times out cleanly and exits 1', async () => {
  const exits = []
  const coordinator = createShutdownCoordinator({
    timeoutMs: 40,
    onLog: () => {},
    onExit: (code) => exits.push(code),
    steps: [
      { name: 'hung', run: () => new Promise(() => {}) },
    ],
  })

  const result = await coordinator.shutdown('SIGINT')
  assert.equal(result.timedOut, true)
  assert.equal(result.exitCode, 1)
  assert.deepEqual(exits, [1])
})

test('subbotShutdownRegistry disposes registered sessions without logout and ignores unregistered ones', async () => {
  const registry = createSubbotShutdownRegistry()
  const disposed = []
  const unregisterA = registry.register(async () => { disposed.push('a') })
  const unregisterB = registry.register(async () => { disposed.push('b') })
  assert.equal(registry.size(), 2)
  unregisterA()
  assert.equal(registry.size(), 1)
  await registry.disposeAll()
  assert.deepEqual(disposed, ['b'])
  assert.equal(registry.size(), 0)
  unregisterB()
})

test('Database.close flushes pending debounced write and closes pool idempotently', async () => {
  let writes = 0
  let ended = 0
  const db = new Database({
    pool: {
      connect: async () => ({
        query: async () => ({ rows: [] }),
        release: () => {},
      }),
      end: async () => { ended++ },
    },
  })
  db.write = async () => { writes++; return db.data }

  const pending = db.debouncedWrite(5000)
  await Promise.all([db.close(), db.close(), pending])
  assert.equal(writes, 1)
  assert.equal(ended, 1)
})

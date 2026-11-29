import test from 'node:test'
import assert from 'node:assert/strict'
import { connectionState, subbotConnectionCounts, readinessSnapshot, shouldReconnectMain, createReconnectGate } from '../lib/connection-health.js'

const socket = (readyState, reported = 'open') => ({ ws: { socket: { readyState } }, user: { jid: 'test' }, oguriConnectionState: reported })

test('stale user and flags never override closed transport', () => {
  const closed = { ...socket(3), isConnected: true, isInit: true }
  assert.equal(connectionState(closed), 'disconnected')
  assert.equal(connectionState(socket(0)), 'connecting')
  assert.equal(connectionState(socket(1)), 'connected')
  assert.equal(connectionState(socket(1, 'close')), 'disconnected')
  assert.equal(connectionState({ user: { id: 'test' } }), 'connecting')
  const live = socket(1)
  assert.deepEqual(subbotConnectionCounts([closed, live, live, null]), { total: 2, connected: 1 })
})

test('readiness separates loaded data, connected transport and maintenance', () => {
  const conn = socket(1)
  assert.equal(readinessSnapshot({ conn, db: { data: {} } }).ready, true)
  assert.equal(readinessSnapshot({ conn, db: {} }).ready, false)
  assert.equal(readinessSnapshot({ conn, db: { data: {} }, maintenance: true }).ready, false)
  assert.equal(readinessSnapshot({ conn, reported: 'close', db: { data: {} } }).ready, false)
})

test('main reconnect rejects terminal, manual and obsolete sessions', () => {
  const source = {}
  const args = { source, current: source, state: 'close', reason: 405 }
  assert.equal(shouldReconnectMain(args), true)
  for (const reason of [401,403,440]) assert.equal(shouldReconnectMain({ ...args, reason }), false)
  assert.equal(shouldReconnectMain({ ...args, current: {} }), false)
  assert.equal(shouldReconnectMain({ ...args, manualDisconnect: true }), false)
  assert.equal(shouldReconnectMain({ ...args, state: 'open' }), false)
})

test('only one reconnect can run per socket and lock clears after failure', async () => {
  const gate = createReconnectGate(), conn = {}
  let release
  const pending = gate(conn, () => new Promise(resolve => { release = resolve }))
  assert.equal(await gate(conn, () => assert.fail('duplicate')), false)
  release()
  assert.equal(await pending, true)
  await assert.rejects(gate(conn, async () => { throw Error('failed') }))
  assert.equal(await gate(conn, async () => {}), true)
})

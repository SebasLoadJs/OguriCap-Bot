import { monitorEventLoopDelay, performance } from 'node:perf_hooks'
import NodeCache from 'node-cache'
import { parseCommand, commandMatches } from '../lib/command-dispatch.js'
import { createSessionLeases } from '../lib/subbot-lifecycle.js'
import { acquireMessageTurn } from '../src/core/commands/message-queue.js'
import { setBoundedTtlEntry } from '../lib/runtime-budgets.js'

const mb = (bytes) => Number((bytes / (1024 * 1024)).toFixed(2))

export async function runRuntimeBenchmark() {
  const loop = monitorEventLoopDelay({ resolution: 10 })
  loop.enable()

  const beforeMem = process.memoryUsage()
  const t0 = performance.now()

  // 1. 5,000 command parses + pattern matches
  const prefixes = ['#', '/', '!', '.']
  const pattern = ['menu', 'perfil', 'play', 'sticker', 'robar', /^help$/i]
  let matched = 0
  for (let i = 0; i < 5000; i++) {
    const parsed = parseCommand(prefixes, `${prefixes[i % prefixes.length]}perfil arg1 arg2`)
    if (parsed && commandMatches(pattern, parsed.command)) matched++
  }

  // 2. 20 synthetic subbots + bounded queue backpressure
  const leases = createSessionLeases((v) => v)
  const releases = []
  const sockets = []
  for (let i = 0; i < 20; i++) {
    releases.push(leases.acquire(`/synthetic/subbot-${i}`))
    sockets.push({ id: i })
  }

  let queueAccepted = 0
  let queueRejected = 0
  const tasks = []
  for (const sock of sockets) {
    for (let j = 0; j < 6; j++) {
      tasks.push(
        acquireMessageTurn(sock, { maxWaiting: 3, timeoutMs: 250 })
          .then(async (releaseTurn) => {
            queueAccepted++
            await new Promise((r) => setTimeout(r, 2))
            releaseTurn()
          })
          .catch(() => {
            queueRejected++
          })
      )
    }
  }
  await Promise.all(tasks)
  for (const rel of releases) rel?.()

  // 3. Bounded TTL map & NodeCache saturation check
  const ttlMap = new Map()
  for (let i = 0; i < 1000; i++) {
    setBoundedTtlEntry(ttlMap, `k-${i}`, { dir: `d-${i}`, ts: i }, { maxEntries: 500, ttlMs: 10000, now: i })
  }
  const cache = new NodeCache({ stdTTL: 60, checkperiod: 0, maxKeys: 1000 })
  for (let i = 0; i < 1000; i++) cache.set(`m-${i}`, i)
  const cacheKeys = cache.keys().length
  cache.close()

  const elapsedMs = Number((performance.now() - t0).toFixed(2))
  loop.disable()
  const afterMem = process.memoryUsage()

  return {
    elapsedMs,
    commandsParsed: 5000,
    commandsMatched: matched,
    syntheticSubbots: sockets.length,
    queueAccepted,
    queueRejected,
    boundedMapSize: ttlMap.size,
    boundedNodeCacheKeys: cacheKeys,
    memoryMB: {
      beforeRss: mb(beforeMem.rss),
      afterRss: mb(afterMem.rss),
      beforeHeapUsed: mb(beforeMem.heapUsed),
      afterHeapUsed: mb(afterMem.heapUsed),
    },
    eventLoopLagMs: {
      p50: Number((loop.percentile(50) / 1e6).toFixed(3)),
      p95: Number((loop.percentile(95) / 1e6).toFixed(3)),
      p99: Number((loop.percentile(99) / 1e6).toFixed(3)),
      max: Number((loop.max / 1e6).toFixed(3)),
    },
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const report = await runRuntimeBenchmark()
  console.log(JSON.stringify(report, null, 2))
}

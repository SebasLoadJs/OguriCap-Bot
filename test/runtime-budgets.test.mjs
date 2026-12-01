import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveWaQueryTimeoutMs, setBoundedTtlEntry } from '../lib/runtime-budgets.js'

test('resolveWaQueryTimeoutMs rejects disabled/invalid values and clamps bounds', () => {
  assert.equal(resolveWaQueryTimeoutMs(undefined), 60000)
  assert.equal(resolveWaQueryTimeoutMs('0'), 60000)
  assert.equal(resolveWaQueryTimeoutMs('-500'), 60000)
  assert.equal(resolveWaQueryTimeoutMs('abc'), 60000)
  assert.equal(resolveWaQueryTimeoutMs('2000'), 10000)
  assert.equal(resolveWaQueryTimeoutMs('999999'), 180000)
  assert.equal(resolveWaQueryTimeoutMs('45000'), 45000)
})

test('setBoundedTtlEntry evicts expired and oldest entries within maxEntries', () => {
  const map = new Map()
  setBoundedTtlEntry(map, 'a', { ts: 100 }, { maxEntries: 2, ttlMs: 1000, now: 100 })
  setBoundedTtlEntry(map, 'b', { ts: 500 }, { maxEntries: 2, ttlMs: 1000, now: 500 })
  assert.equal(map.size, 2)

  // At now=1200, 'a' (ts=100) is expired and evicted before inserting 'c'
  setBoundedTtlEntry(map, 'c', { ts: 1200 }, { maxEntries: 2, ttlMs: 1000, now: 1200 })
  assert.equal(map.has('a'), false)
  assert.equal(map.has('b'), true)
  assert.equal(map.has('c'), true)

  // At now=1300, both 'b' and 'c' are fresh; inserting 'd' evicts oldest 'b'
  setBoundedTtlEntry(map, 'd', { ts: 1300 }, { maxEntries: 2, ttlMs: 1000, now: 1300 })
  assert.equal(map.has('b'), false)
  assert.equal(map.has('c'), true)
  assert.equal(map.has('d'), true)
  assert.equal(map.size, 2)
})

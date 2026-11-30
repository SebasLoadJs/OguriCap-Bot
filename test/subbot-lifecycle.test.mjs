import test from 'node:test'
import assert from 'node:assert/strict'
import { markSubbotStartFailed, shouldExpireSubbotAuth, isCurrentSubbotOpen, createSessionLeases } from '../lib/subbot-lifecycle.js'

test('failed authentication keeps owner and session metadata while clearing temporary codes', () => {
  const record = { owner: 'owner', session_dir: '123', qr_data: 'qr', pairingCode: 'code', estado: 'pendiente' }
  assert.equal(markSubbotStartFailed(record, 'authentication_timeout'), true)
  assert.deepEqual(record, { owner: 'owner', session_dir: '123', qr_data: null, pairingCode: null,
    estado: 'inactivo', connected: false, isOnline: false, last_disconnect_reason: 'authentication_timeout' })
})

test('late startup failures do not overwrite a connected record or expose arbitrary errors', () => {
  const active = { connected: true, estado: 'activo' }
  assert.equal(markSubbotStartFailed(active, 'late failure'), false)
  assert.equal(active.estado, 'activo')
  const record = {}
  markSubbotStartFailed(record, 'secret token in error')
  assert.equal(record.last_disconnect_reason, 'startup_failed')
})

 test('open WebSocket does not prevent expiration of unregistered authentication', () => {
  const socket = { ws: { readyState: 1 }, oguriConnectionState: 'connecting', authState: { creds: { registered: false } } }
  assert.equal(shouldExpireSubbotAuth(socket), true)
  assert.equal(shouldExpireSubbotAuth(socket, { registered: true }), false)
  socket.authState.creds.registered = true
  assert.equal(shouldExpireSubbotAuth(socket), false)
  socket.authState.creds.registered = false
  socket.oguriConnectionState = 'open'
  assert.equal(shouldExpireSubbotAuth(socket), false)
  assert.equal(shouldExpireSubbotAuth(null), false)
})

test('stale and terminal open events cannot publish an active subbot', () => {
  const source = { oguriConnectionState: 'open' }
  assert.equal(isCurrentSubbotOpen(source, source), true)
  assert.equal(isCurrentSubbotOpen(source, {}, false), false)
  assert.equal(isCurrentSubbotOpen(source, source, true), false)
  source.oguriConnectionState = 'close'
  assert.equal(isCurrentSubbotOpen(source, source), false)
})

test('session lease rejects concurrent starts and stale release cannot unlock a new session', () => {
  const leases = createSessionLeases(value => value.toLowerCase())
  const first = leases.acquire('Session')
  assert.equal(typeof first, 'function')
  assert.equal(leases.has('SESSION'), true)
  assert.equal(leases.acquire('SESSION'), null)
  assert.equal(first(), true)
  const next = leases.acquire('session')
  assert.equal(first(), false)
  assert.equal(leases.has('Session'), true)
  assert.equal(next(), true)
  assert.equal(leases.has('session'), false)
})

test('independent session directories have independent leases', () => {
  const leases = createSessionLeases(value => value)
  const a = leases.acquire('/sessions/a')
  const b = leases.acquire('/sessions/b')
  assert.equal(typeof a, 'function')
  assert.equal(typeof b, 'function')
  a()
  assert.equal(leases.has('/sessions/b'), true)
  b()
})

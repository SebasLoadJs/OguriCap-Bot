import test from 'node:test'
import assert from 'node:assert/strict'
import { markSubbotStartFailed } from '../lib/subbot-lifecycle.js'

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

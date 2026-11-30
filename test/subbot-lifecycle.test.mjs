import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, symlinkSync, rmSync, lstatSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { markSubbotStartFailed, shouldExpireSubbotAuth, isCurrentSubbotOpen, createSessionLeases, shouldAcceptSubbotAuthUpdate } from '../lib/subbot-lifecycle.js'
import { deleteSubbotByCode } from '../services/lib/subbot-helpers.js'
import { subbotSessionLeases } from '../lib/subbot-lifecycle.js'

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

test('late QR and pairing updates are rejected after connection or deletion', () => {
  assert.equal(shouldAcceptSubbotAuthUpdate({ estado: 'pendiente' }, { qr_data: 'qr-1' }), true)
  assert.equal(shouldAcceptSubbotAuthUpdate({ estado: 'pendiente' }, { pairingCode: '1234-5678' }), true)
  assert.equal(shouldAcceptSubbotAuthUpdate({ estado: 'activo', connected: true }, { qr_data: 'late-qr' }), false)
  assert.equal(shouldAcceptSubbotAuthUpdate({ estado: 'pendiente', isOnline: true }, { pairingCode: 'late-code' }), false)
  assert.equal(shouldAcceptSubbotAuthUpdate({ estado: 'pendiente' }, { qr_data: 'late-qr' }, { active: false }), false)
})

test('deleteSubbotByCode blocks path traversal, preserves symlink targets and awaits active disposal', async () => {
  const base = mkdtempSync(join(tmpdir(), 'oguri-subbot-del-'))
  const root = join(base, 'subbots')
  const outside = join(base, 'outside')
  mkdirSync(root, { recursive: true })
  mkdirSync(outside, { recursive: true })
  writeFileSync(join(outside, 'keep.txt'), 'safe')

  const oldJadi = global.jadi
  const oldConns = global.conns
  global.jadi = relative(process.cwd(), root)
  global.conns = []
  try {
    // 1. Path traversal in orphan code
    const travRes = await deleteSubbotByCode('../outside', { subbots: {} })
    assert.equal(travRes.success, false)
    assert.equal(existsSync(join(outside, 'keep.txt')), true)

    // 2. Symlink orphan removes link only, never external target
    const linkPath = join(root, 'escape-link')
    symlinkSync(outside, linkPath)
    const linkRes = await deleteSubbotByCode('escape-link', { subbots: {} })
    assert.equal(linkRes.success, true)
    assert.throws(() => lstatSync(linkPath))
    assert.equal(existsSync(join(outside, 'keep.txt')), true)

    // 3. Traversal in record.session_dir never deletes outside
    const dbTrav = { subbots: { bad: { code: 'bad', codigo: 'bad', session_dir: '../outside' } } }
    await deleteSubbotByCode('bad', dbTrav)
    assert.equal(existsSync(join(outside, 'keep.txt')), true)

    // 4. Leased session without socket returns session_busy
    const leasedDir = join(root, 'leased-sub')
    mkdirSync(leasedDir, { recursive: true })
    writeFileSync(join(leasedDir, 'creds.json'), '{}')
    const release = subbotSessionLeases.acquire(leasedDir)
    assert.ok(release)
    try {
      const busyRes = await deleteSubbotByCode('leased-sub', { subbots: { 'leased-sub': { code: 'leased-sub', session_dir: 'leased-sub' } } })
      assert.equal(busyRes.success, false)
      assert.equal(busyRes.error, 'session_busy')
      assert.equal(existsSync(join(leasedDir, 'creds.json')), true)
    } finally {
      release()
    }

    // 5. Active socket matched via record.session_dir awaits disposal before rmSync so delayed write cannot recreate creds
    const activeDir = join(root, 'pushname_dir')
    mkdirSync(activeDir, { recursive: true })
    let disposed = false
    const sock = {
      subbotCode: '999',
      sessionPath: activeDir,
      logout: async () => {},
      disposeSubbotSession: async () => {
        await new Promise(r => setTimeout(r, 20))
        writeFileSync(join(activeDir, 'creds.json'), '{}')
        disposed = true
      },
    }
    global.conns.push(sock)
    const activeDb = { subbots: { '999': { code: '999', codigo: '999', session_dir: 'pushname_dir' } } }
    const okRes = await deleteSubbotByCode('999', activeDb)
    assert.equal(okRes.success, true)
    assert.equal(disposed, true)
    assert.equal(existsSync(activeDir), false)
  } finally {
    global.jadi = oldJadi
    global.conns = oldConns
    rmSync(base, { recursive: true, force: true })
  }
})

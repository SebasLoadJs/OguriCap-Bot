import test from 'node:test'
import assert from 'node:assert/strict'
import { loadMusicVoip, createVoipSocketRegistry } from '../lib/music-voip-runtime.js'

const versions = { baileys: '7.2.1', 'baileys-voip': '0.1.1', 'node-datachannel': '0.33.6' }
const api = { createCallManager() {}, createAudioPlayer() {}, createAudioResource() {} }
const version = name => versions[name]
const target = '123@s.whatsapp.net'

test('disabled mode does not read packages or import native code', async () => {
 assert.equal(await loadMusicVoip({ readVersion: () => assert.fail(), importer: () => assert.fail() }), null)
})

test('rejects old, prerelease or missing dependencies before import', async () => {
 for (const [name, value] of [['baileys','7.0.0-rc14'], ['baileys','7.2.0-rc1'], ['baileys','8.0.0'], ['baileys-voip',undefined], ['node-datachannel','0.33.5']]) {
  await assert.rejects(loadMusicVoip({ enabled: true, readVersion: key => key === name ? value : version(key), importer: () => assert.fail() }), /incompatible/i)
 }
})

test('compatible dependencies load only the required exports', async () => {
 const loaded = await loadMusicVoip({ enabled: true, readVersion: version, importer: async () => api })
 assert.equal(loaded, api)
 await assert.rejects(loadMusicVoip({ enabled: true, readVersion: version, importer: async () => ({}) }), /exports/i)
})

test('socket registration is lazy and isolated; stale disconnect cannot remove replacement', async () => {
 const managers = []
 const registry = createVoipSocketRegistry({ createCallManager: socket => {
  const manager = { socket, place: async (jid, options) => ({ socket, jid, options }), destroy: async () => {} }
  managers.push(manager); return manager
 } })
 const a = {}, b = {}, replacement = {}
 registry.attach('a', a); registry.attach('b', b)
 assert.equal(managers.length, 0)
 assert.throws(() => registry.attach('b', a), /registered/i)
 assert.equal((await registry.place('a', target)).socket, a)
 assert.equal((await registry.place('b', target)).socket, b)
 assert.equal(managers.length, 2)
 assert.deepEqual((await registry.place('a', target)).options, { video: false })
 assert.equal(await registry.detach('a', a), true)
 registry.attach('a', replacement)
 assert.equal(await registry.detach('a', a), false)
 assert.equal((await registry.place('a', target)).socket, replacement)
})

test('disconnect during placement hangs up late call before permitting replacement', async () => {
 let resolve, hangups = 0
 const pending = new Promise(r => { resolve = r })
 const registry = createVoipSocketRegistry({ createCallManager: () => ({ place: () => pending, destroy: async () => {} }) })
 const socket = {}; registry.attach('a', socket)
 const opening = registry.place('a', target)
 const rejected = assert.rejects(opening, /closed/i)
 const closing = registry.detach('a', socket)
 assert.throws(() => registry.attach('a', {}), /registered/i)
 const late = { status: 'active', hangup: async () => { hangups++; late.status = 'ended' } }
 resolve(late)
 await rejected; await closing
 assert.equal(hangups, 1)
 registry.attach('a', {})
})

test('failed destroy blocks new placements and allows retry', async () => {
 let fail = true
 const registry = createVoipSocketRegistry({ createCallManager: () => ({ place: async () => ({}), destroy: async () => { if (fail) throw Error('failed') } }) })
 const socket = {}; registry.attach('a', socket); await registry.place('a', target)
 await assert.rejects(registry.detach('a', socket), /failed/)
 await assert.rejects(registry.place('a', target), /closed/i)
 assert.throws(() => registry.attach('a', {}), /registered/i)
 fail = false; await registry.detach('a', socket); registry.attach('a', {})
})

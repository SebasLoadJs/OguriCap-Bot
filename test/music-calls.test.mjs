import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { createMusicCalls } from '../lib/music-calls.js'

const scope = { accountId: 'bot-a', chatId: '123@s.whatsapp.net', actorId: '123@s.whatsapp.net', consent: true }
const defer = () => { let resolve; const promise = new Promise(r => { resolve = r }); return { promise, resolve } }
const tick = () => new Promise(r => setImmediate(r))
function fixture({ pending, ringing = false, timeoutMs = 1000, hangupFails = false } = {}) {
 const call = new EventEmitter(), events = [], reservations = new Set()
 call.status = ringing ? 'ringing' : 'active'
 call.hangup = async () => { events.push('hangup'); if (hangupFails) throw Error('failed'); call.status = 'ended'; call.emit('ended') }
 const sessions = {
  open() { if (reservations.size) throw Error('capacity'); const handle = {}; reservations.add(handle); return handle },
  release(handle) { events.push('release'); return reservations.delete(handle) }
 }
 const playback = { close() { events.push('close') } }
 const manager = createMusicCalls({ sessions, timeoutMs,
  place: async (account, target) => { events.push([account, target]); return pending ? pending.promise : call },
  createPlayback: () => playback })
 return { manager, call, events, reservations, playback }
}

test('rejects unconsented, group and third-party calls before reserving', async () => {
 const f = fixture()
 for (const invalid of [{ ...scope, consent: false }, { ...scope, chatId: '1@g.us', actorId: '1@g.us' }, { ...scope, actorId: '999@s.whatsapp.net' }]) await assert.rejects(f.manager.start(invalid))
 assert.equal(f.reservations.size, 0)
 assert.deepEqual(f.events, [])
})

test('waits for active, deduplicates start, exposes playback only to owner', async () => {
 const f = fixture({ ringing: true })
 const first = f.manager.start(scope), second = f.manager.start(scope)
 await tick()
 assert.equal(f.manager.get(scope), null)
 f.call.status = 'active'; f.call.emit('stateChange')
 assert.equal(await first, f.playback); assert.equal(await second, f.playback)
 assert.equal(f.manager.get(scope), f.playback)
 assert.equal(f.manager.get({ ...scope, actorId: '999@s.whatsapp.net' }), null)
 assert.deepEqual(f.events, [['bot-a','123@s.whatsapp.net']])
 await f.manager.close(scope)
 assert.deepEqual(f.events.slice(1), ['close','hangup','release'])
 assert.equal(f.reservations.size, 0)
 assert.equal(f.call.listenerCount('ended'), 0)
})

test('timeout rejects promptly but retains capacity until late call is hung up', async () => {
 const pending = defer(), f = fixture({ pending, timeoutMs: 20 })
 await assert.rejects(f.manager.start(scope), /timed out/)
 assert.equal(f.reservations.size, 1)
 await assert.rejects(f.manager.start(scope), /closing/)
 pending.resolve(f.call); await tick(); await tick()
 assert.deepEqual(f.events.slice(1), ['hangup','release'])
 assert.equal(f.reservations.size, 0)
})

test('remote end closes playback and releases reservation without another hangup', async () => {
 const f = fixture()
 await f.manager.start(scope)
 f.call.status = 'ended'; f.call.emit('ended'); await tick()
 assert.deepEqual(f.events.slice(1), ['close','release'])
 assert.equal(f.manager.get(scope), null)
 assert.equal(f.reservations.size, 0)
})

test('closing while ringing rejects start and removes event listeners', async () => {
 const f = fixture({ ringing: true })
 const starting = f.manager.start(scope), rejected = assert.rejects(starting, /cancelled/)
 await tick(); await f.manager.close(scope); await rejected
 assert.equal(f.call.listenerCount('stateChange'), 0)
 assert.equal(f.call.listenerCount('ended'), 0)
 assert.equal(f.reservations.size, 0)
})

test('failed hangup retains reservation and permits cleanup retry', async () => {
 const f = fixture({ hangupFails: true })
 await f.manager.start(scope)
 await assert.rejects(f.manager.close(scope), /cleanup failed/)
 assert.equal(f.reservations.size, 1)
 assert.equal(f.manager.get(scope), null)
 await assert.rejects(f.manager.start(scope), /closing/)
 f.call.hangup = async () => { f.call.status = 'ended' }
 await f.manager.close(scope)
 assert.equal(f.reservations.size, 0)
 assert.equal(f.events.filter(x => x === 'close').length, 1)
})

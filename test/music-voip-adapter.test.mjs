import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { createVoipAudioAdapter } from '../lib/music-voip-adapter.js'

const track = { videoId: 'AAAAAAAAAAA', title: 'Test' }
const tick = () => new Promise(resolve => setImmediate(resolve))
function fixture({ prepareResource, playError, stopError } = {}) {
 const resources = [], players = [], events = []
 const call = { status: 'active', current: null, subscribe(player) {
  this.current = player
  return { unsubscribe: () => { if (this.current === player) this.current = null } }
 } }
 const createAudioPlayer = () => {
  const player = new EventEmitter()
  player.play = resource => { player.resource = resource; if (playError) throw Error('play failed') }
  player.pause = () => true
  player.unpause = () => true
  player.stop = () => { if (stopError) throw Error('stop failed'); player.emit('idle'); return true }
  players.push(player)
  return player
 }
 const makeResource = () => { const r = { ended: false, destroyed: 0, destroy() { this.destroyed++ } }; resources.push(r); return r }
 const open = createVoipAudioAdapter({ call, createAudioPlayer, prepareResource: prepareResource || (async () => makeResource()), onCallbackError: e => events.push(e.message) })
 const abort = new AbortController()
 const options = { signal: abort.signal, onEnd: () => events.push('end'), onError: () => events.push('error') }
 return { open, abort, options, call, players, resources, events, makeResource }
}

test('only an active call can receive a resource; pause/resume and stop are scoped', async () => {
 const f = fixture()
 f.call.status = 'ringing'
 await assert.rejects(f.open(track, f.options), /active call/i)
 assert.equal(f.resources.length, 0)
 f.call.status = 'active'
 const handle = await f.open(track, f.options)
 assert.equal(handle.pause(), true)
 assert.equal(handle.resume(), true)
 handle.stop(); handle.stop()
 await tick()
 assert.equal(f.call.current, null)
 assert.equal(f.players[0].listenerCount('idle'), 0)
 assert.equal(f.resources[0].destroyed, 1)
 assert.equal(handle.pause(), false)
 assert.deepEqual(f.events, [])
})

test('natural end advances once; idle followed by error is a failure', async () => {
 const f = fixture()
 const first = await f.open(track, f.options)
 f.resources[0].ended = true
 f.players[0].emit('idle'); f.players[0].emit('idle')
 await tick()
 assert.deepEqual(f.events, ['end'])
 first.stop()
 const second = await f.open(track, f.options)
 f.resources[1].ended = true
 f.players[1].emit('idle'); f.players[1].emit('error', Error('decode'))
 await tick()
 assert.deepEqual(f.events, ['end', 'error'])
 second.stop()
})

test('resource error or unexpected idle is never natural completion', async () => {
 const f = fixture()
 let handle = await f.open(track, f.options)
 f.resources[0].ended = true; f.resources[0].error = Error('ffmpeg')
 f.players[0].emit('idle'); await tick(); handle.stop()
 handle = await f.open(track, f.options)
 f.players[1].emit('idle'); await tick(); handle.stop()
 assert.deepEqual(f.events, ['error', 'error'])
})

test('abort while preparing destroys late resource without subscribing', async () => {
 let resolve
 const deferred = new Promise(r => { resolve = r })
 const f = fixture({ prepareResource: () => deferred })
 const opening = f.open(track, f.options)
 f.abort.abort(); const resource = f.makeResource(); resolve(resource)
 await assert.rejects(opening, { name: 'AbortError' })
 assert.equal(resource.destroyed, 1)
 assert.equal(f.players.length, 0)
 assert.equal(f.call.current, null)
})

test('abort of old resource does not unsubscribe newer player', async () => {
 const f = fixture()
 const old = await f.open(track, f.options)
 const nextAbort = new AbortController()
 const next = await f.open(track, { ...f.options, signal: nextAbort.signal })
 f.abort.abort(); old.stop()
 assert.equal(f.call.current, f.players[1])
 assert.equal(f.resources[1].destroyed, 0)
 next.stop()
 assert.equal(f.call.current, null)
})

test('failed setup releases subscription and resource', async () => {
 const f = fixture({ playError: true })
 await assert.rejects(f.open(track, f.options), /play failed/)
 assert.equal(f.call.current, null)
 assert.equal(f.resources[0].destroyed, 1)
 assert.equal(f.players[0].listenerCount('idle'), 0)
})

test('cleanup failure does not prevent unsubscribe and remains visible on repeated stop', async () => {
 const f = fixture({ stopError: true })
 const handle = await f.open(track, f.options)
 f.abort.abort()
 assert.throws(() => handle.stop(), /cleanup failed/i)
 assert.equal(f.call.current, null)
 assert.equal(f.resources[0].destroyed, 1)
})

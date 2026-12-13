import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { createMusicLiveService } from '../lib/music-live-service.js'

const scope = { accountId: 'bot-a', chatId: '123@s.whatsapp.net', actorId: '123@s.whatsapp.net', consent: true }
const a = { videoId: 'AAAAAAAAAAA', title: 'A' }
const b = { videoId: 'BBBBBBBBBBB', title: 'B' }
const tick = () => new Promise(resolve => setImmediate(resolve))
function fixture(options = {}) {
 const calls = [], players = [], resources = [], lookups = []
 const service = createMusicLiveService({ enabled: true,
  place: async (accountId, target) => {
   const call = new EventEmitter()
   Object.assign(call, { status: 'active', accountId, target, hangups: 0, current: null })
   call.subscribe = player => { call.current = player; return { unsubscribe() { if (call.current === player) call.current = null } } }
   call.hangup = async () => { call.hangups++; call.status = 'ended'; call.emit('ended') }
   calls.push(call); return call
  },
  cache: { get: async id => { lookups.push(id); return Buffer.from('synthetic') } },
  createAudioResource: stream => {
   const resource = { ended: false, destroy() { stream.destroy() } }
   resources.push(resource); return resource
  },
  createAudioPlayer: () => {
   const player = new EventEmitter()
   player.play = resource => { player.resource = resource }
   player.pause = () => true; player.unpause = () => true
   player.stop = () => { player.resource?.destroy(); return true }
   players.push(player); return player
  }, ...options })
 return { service, calls, players, resources, lookups }
}

test('disabled by default, and invalid requests never dial', async () => {
 const disabled = createMusicLiveService()
 assert.equal(disabled.status(scope), null)
 await assert.rejects(disabled.play(scope, a), /disabled/i)
 const f = fixture()
 await assert.rejects(f.service.play(scope, { videoId: 'bad' }), /invalid video ID/i)
 await assert.rejects(f.service.play({ ...scope, consent: false }, a), /consent/i)
 await assert.rejects(f.service.play({ ...scope, actorId: '456@s.whatsapp.net' }, a), /private/i)
 await assert.rejects(f.service.enqueue(scope, a), /no active/i)
 assert.equal(f.calls.length, 0)
})

test('composes real queue, reservation, call, media and playback modules', async () => {
 const f = fixture()
 const current = await f.service.play(scope, a)
 assert.equal(current.state, 'playing')
 assert.equal(current.current.videoId, a.videoId)
 assert.equal(Object.hasOwn(current.current, 'token'), false)
 assert.deepEqual(f.lookups, [a.videoId])
 await f.service.enqueue(scope, b)
 assert.equal(f.calls.length, 1)
 assert.equal(f.service.status(scope).pending[0].videoId, b.videoId)
 assert.equal(f.service.pause(scope), true)
 assert.equal(f.service.status(scope).state, 'paused')
 assert.equal(f.service.resume(scope), true)
 f.service.repeat(scope, 'off')
 f.resources[0].ended = true; f.players[0].emit('idle'); await tick(); await tick()
 assert.equal(f.service.status(scope).current.videoId, b.videoId)
 assert.deepEqual(f.lookups, [a.videoId, b.videoId])
 f.service.stop(scope)
 assert.equal(f.service.status(scope).state, 'idle')
 assert.equal(f.calls[0].hangups, 0)
 assert.equal(await f.service.leave(scope), true)
 assert.equal(f.calls[0].hangups, 1)
 assert.equal(f.service.status(scope), null)
})

test('only the owner can control playback, and capacity is shared across accounts', async () => {
 const f = fixture()
 await f.service.play(scope, a)
 const wrong = { ...scope, actorId: '456@s.whatsapp.net' }
 assert.equal(f.service.status(wrong), null)
 assert.throws(() => f.service.pause(wrong), /no active/i)
 assert.equal(await f.service.leave(wrong), false)
 await assert.rejects(f.service.play({ ...scope, accountId: 'bot-b' }, a), /session limit/i)
 assert.equal(f.calls.length, 1)
 await f.service.leave(scope)
 await f.service.play({ ...scope, accountId: 'bot-b' }, b)
 assert.equal(f.calls.length, 2)
 await f.service.shutdown()
})

test('disconnect closes only the account and shutdown blocks future starts', async () => {
 const f = fixture({ maxSessions: 2 })
 const other = { ...scope, accountId: 'bot-b' }
 await f.service.play(scope, a); await f.service.play(other, b)
 await f.service.closeAccount('bot-a')
 assert.equal(f.service.status(scope), null)
 assert.equal(f.service.status(other).state, 'playing')
 await f.service.shutdown()
 assert.equal(f.service.status(other), null)
 assert.equal(f.calls[1].hangups, 1)
 await assert.rejects(f.service.play(scope, a), /shutdown/i)
})

test('closing during preparation prevents late audio from starting', async () => {
 let finish
 const pending = new Promise(resolve => { finish = resolve })
 const f = fixture({ cache: { get: () => pending } })
 const opening = f.service.play(scope, a)
 const rejected = assert.rejects(opening, /closed/i)
 await tick()
 assert.equal(f.service.status(scope).state, 'loading')
 await f.service.leave(scope)
 finish(Buffer.from('late'))
 await rejected
 assert.equal(f.players.length, 0)
 assert.equal(f.service.status(scope), null)
})

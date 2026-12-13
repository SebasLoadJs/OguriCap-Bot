import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicQueue } from '../lib/music-queue.js'
import { createMusicPlayback } from '../lib/music-playback.js'

const a = { videoId: 'AAAAAAAAAAA', title: 'A' }
const b = { videoId: 'BBBBBBBBBBB', title: 'B' }
const defer = () => { let resolve; const promise = new Promise(r => { resolve = r }); return { promise, resolve } }
function fixture(options = {}) {
 const queue = createMusicQueue()
 const calls = []
 const open = async (track, events) => {
  const call = { track, events, stopped: 0, paused: false,
   stop() { this.stopped++ }, pause() { this.paused = true; return true }, resume() { this.paused = false; return true } }
  calls.push(call)
  if (options.beforeOpen) await options.beforeOpen(call)
  return call
 }
 return { queue, calls, player: createMusicPlayback({ queue, open }) }
}

test('starts, pauses, resumes and advances on natural completion', async () => {
 const { queue, calls, player } = fixture()
 queue.add(a); queue.add(b)
 await player.start()
 assert.equal(player.snapshot().state, 'playing')
 await player.start()
 assert.equal(calls.length, 1)
 assert.equal(player.pause(), true)
 assert.equal(player.snapshot().state, 'paused')
 assert.equal(calls[0].paused, true)
 assert.equal(player.resume(), true)
 await calls[0].events.onEnd()
 assert.equal(player.snapshot().current.track.videoId, b.videoId)
 assert.equal(calls[0].stopped, 1)
 await calls[1].events.onEnd()
 assert.equal(player.snapshot().state, 'idle')
})

test('skip aborts loading and disposes a late handle without affecting the next track', async () => {
 const pending = defer()
 const { queue, calls, player } = fixture({ beforeOpen: c => c.track.videoId === a.videoId ? pending.promise : undefined })
 queue.add(a); queue.add(b)
 const starting = player.start()
 assert.equal(player.snapshot().state, 'loading')
 await player.skip()
 assert.equal(calls[0].events.signal.aborted, true)
 assert.equal(player.snapshot().current.track.videoId, b.videoId)
 pending.resolve(); await starting
 assert.equal(calls[0].stopped, 1)
 assert.equal(calls[1].stopped, 0)
 await calls[0].events.onEnd()
 assert.equal(player.snapshot().current.track.videoId, b.videoId)
})

test('stop clears repeat and ignores stale end and error events', async () => {
 const { queue, calls, player } = fixture()
 queue.add(a); queue.setRepeat('track')
 await player.start(); player.stop()
 assert.equal(calls[0].events.signal.aborted, true)
 await calls[0].events.onEnd(); await calls[0].events.onError()
 assert.equal(player.snapshot().state, 'idle')
 assert.equal(player.snapshot().repeat, 'off')
 assert.equal(calls.length, 1)
})

test('failed preparation advances without repeating a failed track', async () => {
 const { queue, calls, player } = fixture({ beforeOpen: c => { if (c.track.videoId === a.videoId) throw Error('test failure') } })
 queue.add(a); queue.add(b); queue.setRepeat('track')
 await player.start()
 assert.equal(calls.length, 2)
 assert.equal(player.snapshot().current.track.videoId, b.videoId)
 assert.equal(player.snapshot().state, 'playing')
})

test('close is idempotent and invalidates pending preparation', async () => {
 const pending = defer()
 const { queue, calls, player } = fixture({ beforeOpen: () => pending.promise })
 queue.add(a)
 const starting = player.start()
 player.close(); player.close()
 pending.resolve(); await starting
 assert.equal(calls[0].stopped, 1)
 assert.equal(player.snapshot().state, 'closed')
 await assert.rejects(player.start(), /Playback closed/)
 assert.equal(player.pause(), false)
})

test('synchronous end during open does not revive an obsolete resource', async () => {
 const { queue, calls, player } = fixture({ beforeOpen: c => { if (c.track.videoId === a.videoId) void c.events.onEnd() } })
 queue.add(a); queue.add(b)
 await player.start()
 assert.equal(calls[0].stopped, 1)
 assert.equal(player.snapshot().current.track.videoId, b.videoId)
 assert.equal(player.snapshot().state, 'playing')
})

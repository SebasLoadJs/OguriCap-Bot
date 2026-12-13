import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicQueue } from '../lib/music-queue.js'

const a = { videoId: 'AAAAAAAAAAA', title: 'A' }
const b = { videoId: 'BBBBBBBBBBB', title: 'B' }

test('queues are isolated and start is idempotent', () => {
 const q = createMusicQueue(), other = createMusicQueue()
 q.add(a); q.add(b)
 const first = q.start()
 assert.equal(first.track.videoId, a.videoId)
 assert.deepEqual(q.start(), first)
 assert.equal(other.start(), null)
 assert.equal(q.finish(first.token).track.videoId, b.videoId)
 assert.equal(q.snapshot().pending.length, 0)
})

test('skip and stop invalidate late track-end callbacks', () => {
 const q = createMusicQueue()
 q.add(a); q.add(b)
 const first = q.start(), second = q.skip()
 assert.equal(second.track.videoId, b.videoId)
 assert.equal(q.finish(first.token), null)
 assert.deepEqual(q.snapshot().current, second)
 q.stop(); q.add(a)
 const third = q.start()
 assert.notEqual(third.token, first.token)
 assert.equal(q.finish(second.token), null)
 assert.deepEqual(q.snapshot().current, third)
})

test('repeat track and queue work only for natural completion', () => {
 const q = createMusicQueue()
 q.add(a); q.add(b); q.setRepeat('track')
 const first = q.start(), repeat = q.finish(first.token)
 assert.equal(repeat.track.videoId, a.videoId)
 assert.notEqual(repeat.token, first.token)
 const second = q.skip()
 assert.equal(second.track.videoId, b.videoId)
 q.add(a); q.setRepeat('queue')
 const third = q.finish(second.token)
 assert.equal(third.track.videoId, a.videoId)
 assert.equal(q.snapshot().pending[0].videoId, b.videoId)
 q.stop()
 assert.equal(q.snapshot().repeat, 'off')
 assert.equal(q.start(), null)
})

test('failed tracks do not repeat and stale failures are ignored', () => {
 const q = createMusicQueue()
 q.add(a); q.add(b); q.setRepeat('track')
 const first = q.start(), next = q.fail(first.token)
 assert.equal(next.track.videoId, b.videoId)
 assert.equal(q.fail(first.token), null)
 assert.equal(q.fail(next.token), null)
 assert.equal(q.snapshot().current, null)
})

test('bounded queue validates input and protects internal track data', () => {
 const q = createMusicQueue({ maxTracks: 2 })
 assert.throws(() => q.add({ videoId: 'bad' }), /Invalid video ID/)
 assert.throws(() => q.setRepeat('bad'), /Invalid repeat mode/)
 const track = { ...a, url: 'https://invalid.example', title: '  A\n*B*  ' }
 q.add(track); track.title = 'Changed'; q.add(b)
 assert.throws(() => q.add(a), /Queue full/)
 const first = q.start()
 assert.equal(first.track.title, 'A B')
 assert.equal(first.track.url, 'https://youtu.be/AAAAAAAAAAA')
 assert.throws(() => q.add(a), /Queue full/)
 assert.throws(() => { first.track.title = 'Changed' }, TypeError)
 q.snapshot().pending.pop()
 assert.equal(q.snapshot().pending.length, 1)
})

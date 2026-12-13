import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicSessions } from '../lib/music-sessions.js'

const scope = { accountId: 'bot-a', chatId: 'group-a', actorId: 'dj-a' }
const track = { videoId: 'AAAAAAAAAAA', title: 'A' }
const open = (registry, overrides = {}) => registry.open({ ...scope, consent: true, ...overrides })

test('requires explicit consent and validated scope before reserving capacity', () => {
 const registry = createMusicSessions()
 assert.throws(() => registry.open(scope), /Consent required/)
 assert.throws(() => open(registry, { actorId: '' }), /Invalid actorId/)
 assert.equal(registry.size(), 0)
 assert.ok(open(registry))
})

test('isolates accounts and chats and restricts controls to the session owner', () => {
 const registry = createMusicSessions({ maxSessions: 3 })
 const first = open(registry)
 const second = open(registry, { accountId: 'bot-b' })
 const third = open(registry, { chatId: 'group-b' })
 first.add(track)
 assert.equal(first.start().track.videoId, track.videoId)
 assert.equal(second.start(), null)
 assert.equal(third.start(), null)
 assert.equal(registry.get(scope), first)
 assert.equal(registry.get({ ...scope, actorId: 'other' }), null)
 assert.equal(registry.close({ ...scope, actorId: 'other' }), false)
 assert.throws(() => open(registry, { actorId: 'other' }), /Session occupied/)
 assert.equal(open(registry), first)
})

test('bounds global sessions and queue sizes and releases capacity on close', () => {
 const registry = createMusicSessions({ maxSessions: 1, maxTracks: 1 })
 const first = open(registry)
 first.add(track)
 assert.throws(() => first.add(track), /Queue full/)
 assert.throws(() => open(registry, { chatId: 'group-b' }), /Session limit/)
 assert.equal(registry.close(scope), true)
 assert.equal(registry.size(), 0)
 assert.ok(open(registry, { chatId: 'group-b' }))
})

test('stale handles and callbacks cannot change a replacement session', () => {
 const registry = createMusicSessions()
 const old = open(registry)
 old.add(track)
 const previous = old.start()
 assert.equal(registry.release(old), true)
 const next = open(registry)
 next.add(track)
 const current = next.start()
 assert.equal(registry.release(old), false)
 assert.equal(old.finish(previous.token), null)
 assert.throws(() => old.add(track), /Session closed/)
 assert.deepEqual(next.snapshot().current, current)
 assert.equal(registry.get(scope), next)
})

test('disconnect cleanup is account scoped and idempotent', () => {
 const registry = createMusicSessions({ maxSessions: 3 })
 const first = open(registry)
 const second = open(registry, { chatId: 'group-b' })
 const other = open(registry, { accountId: 'bot-b' })
 assert.equal(registry.closeAccount('bot-a'), 2)
 assert.equal(registry.closeAccount('bot-a'), 0)
 assert.equal(registry.size(), 1)
 assert.throws(() => first.start(), /Session closed/)
 assert.throws(() => second.snapshot(), /Session closed/)
 assert.equal(registry.get({ ...scope, accountId: 'bot-b' }), other)
 assert.equal(registry.closeAll(), 1)
 assert.equal(registry.size(), 0)
})

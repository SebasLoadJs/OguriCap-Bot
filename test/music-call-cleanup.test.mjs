import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { createMusicCalls } from '../lib/music-calls.js'

const scope = { accountId: 'bot', chatId: '123@s.whatsapp.net', actorId: '123@s.whatsapp.net', consent: true }

test('a resolved hangup without ended status must not release capacity', async () => {
 const call = new EventEmitter()
 call.status = 'active'
 call.hangup = async () => {}
 const handle = {}
 let reserved = false
 const sessions = {
  open() { assert.equal(reserved, false); reserved = true; return handle },
  release(value) { assert.equal(value, handle); reserved = false }
 }
 const manager = createMusicCalls({ sessions, place: async () => call, createPlayback: () => ({ close() {} }) })
 await manager.start(scope)
 await assert.rejects(manager.close(scope), /cleanup failed/i)
 assert.equal(reserved, true)
 await assert.rejects(manager.start(scope), /closing/i)
 call.hangup = async () => { call.status = 'ended' }
 await manager.close(scope)
 assert.equal(reserved, false)
})

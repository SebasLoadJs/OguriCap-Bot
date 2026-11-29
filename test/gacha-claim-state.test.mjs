import test from 'node:test'
import assert from 'node:assert/strict'
import { currentQuotedRoll, sameRoll } from '../lib/gacha-claim-state.js'

test('only the actual latest rolled message can be claimed', () => {
  const chat = { lastRolledId: 42, lastRolledCharacter: { id: '42' }, lastRolledMsgId: 'm1' }
  assert.deepEqual(currentQuotedRoll(chat, { key: { id: 'm1' } }), { messageId: 'm1', characterId: '42' })
  assert.equal(currentQuotedRoll(chat, { id: 'other', text: '42' }), null)
  assert.equal(currentQuotedRoll(chat, { text: '42' }), null)
  assert.equal(currentQuotedRoll({ ...chat, lastRolledId: '43' }, { id: 'm1' }), null)
})
test('new roll invalidates a previously captured claim after await', () => {
  const chat = { lastRolledId: '42', lastRolledCharacter: { id: '42' }, lastRolledMsgId: 'm1' }
  const roll = currentQuotedRoll(chat, { id: 'm1' })
  assert.equal(sameRoll(chat, roll), true)
  chat.lastRolledMsgId = 'm2'
  assert.equal(sameRoll(chat, roll), false)
})

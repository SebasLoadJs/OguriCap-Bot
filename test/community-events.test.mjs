import test from 'node:test'
import assert from 'node:assert/strict'
import { parsePoll, parseEvent } from '../lib/community-events.js'
import handler from '../plugins/group-community-events.js'

test('parse poll validates empty and duplicate options', () => {
  assert.deepEqual(parsePoll('Pregunta | A | B').poll.values, ['A','B'])
  assert.throws(() => parsePoll('Pregunta | A | a'))
  assert.throws(() => parsePoll('Pregunta | A | '))
})
test('events require explicit offset and actual future calendar date', () => {
  const payload = parseEvent('Evento | 2030-05-12T20:30-03:00 | Anime', 0)
  assert.equal(payload.event.startTime, Date.parse('2030-05-12T23:30Z')/1000)
  assert.throws(() => parseEvent('Evento | 2030-02-30T20:30-03:00', 0))
  assert.throws(() => parseEvent('Evento | 2030-05-12T20:30', 0))
  assert.throws(() => parseEvent('Evento | 2030-05-12T20:30+14:30', 0))
})
test('community handler requires admin in groups and sends native poll', async () => {
  const sent = [], replies = [], reactions = []
  const conn = { sendMessage: async (...args) => sent.push(args), reply: async (...args) => replies.push(args) }
  const m = { chat:'group', isGroup:true, react: async e => reactions.push(e) }
  const extra = { conn, command:'encuesta', text:'Pregunta | A | B' }
  await handler(m, extra)
  assert.equal(sent.length,0)
  await handler(m,{...extra,isAdmin:true})
  assert.equal(sent[0][1].poll.name,'Pregunta')
  assert.deepEqual(reactions,['✅'])
  await handler(m,{...extra,isAdmin:true,conn:{...conn,sendMessage:async()=>{throw Error('unsupported')}}})
  assert.match(replies.at(-1)[1],/No se pudo enviar/)
  assert.equal(reactions.length,1)
  await handler(m,{...extra,isAdmin:true,conn:{...conn,subbotRuntimeConfig:{communityEvents:false}}})
  assert.match(replies.at(-1)[1],/desactivada/)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import handler, { buildMusicSelection } from '../plugins/downloads-play.js'

const track = { videoId: 'YuMW7h25Euo', title: 'Canción\n*otra*', author: { name: 'Artista' }, timestamp: '3:10' }

test('music selection keeps stable audio, video and voice note commands and no active live action', () => {
 const result = buildMusicSelection(track, '.')
 assert.deepEqual(result.rows.map(row => row.id), [
  '.yta https://youtu.be/YuMW7h25Euo', '.play2 https://youtu.be/YuMW7h25Euo', '.play https://youtu.be/YuMW7h25Euo'
 ])
 assert.match(result.text, /En vivo: no disponible/)
 for (const row of result.rows) assert.ok(result.text.includes(row.id))
 assert.ok(!result.text.includes('Canción\n*otra*'))
})

test('rejects malformed video ids and prefixes', () => {
 assert.throws(() => buildMusicSelection({ ...track, videoId: 'invalid;command' }, '.'), /Invalid music video ID/)
 assert.throws(() => buildMusicSelection(track, '.\nmenu'), /Invalid command prefix/)
})

test('missing metadata is safe and no raw provider URL is used', () => {
 const result = buildMusicSelection({ videoId: track.videoId, url: 'https://example.invalid/evil' }, '#')
 assert.match(result.text, /Sin título/)
 assert.ok(!result.text.includes('example.invalid'))
})

test('selector retains download aliases and group scope', () => {
 for (const alias of ['play', 'yta', 'play2', 'music', 'playaudio']) assert.ok(handler.command.includes(alias))
 assert.equal(handler.group, true)
})

test('empty music selection returns usage without accessing search or download providers', async () => {
 const replies = []
 const conn = { reply: async (...args) => { replies.push(args) } }
 for (const [command, text] of [['music', ''], ['play', '--menu'], ['music', 'x'.repeat(201)]]) {
  await handler({ chat: 'test' }, { conn, text, usedPrefix: '.', command })
 }
 assert.equal(replies.length, 3)
 for (const reply of replies) assert.match(reply[1], /\.music Blue Bird/)
})

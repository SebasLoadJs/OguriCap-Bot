import test from 'node:test'
import assert from 'node:assert/strict'
import { renderCard, renderCommandError, renderPermission, safeReact, sendCard } from '../lib/oguri-ui.js'
import { isWebpBuffer } from '../lib/sticker-validation.js'

test('shared cards render consistent sections and omit empty fields', () => {
  assert.equal(renderCard({ body: 'Hola' }), 'Hola')
  assert.match(renderCard({ title: 'MENÚ', lines: ['✧ #menu'], footer: 'OguriCap' }), /MENÚ[\s\S]*#menu[\s\S]*OguriCap/)
  assert.match(renderPermission('owner', 'restart'), /restart/)
  assert.equal(renderPermission('unknown'), null)
  assert.match(renderCommandError('abc12345', '.'), /abc12345[\s\S]*\.menu/)
})

test('failed reactions never fail a command; actual reply is awaited', async () => {
  await safeReact({ react: async () => { throw Error('offline') } }, '✅')
  await safeReact({}, '✅')
  const m = { chat: 'test' }
  assert.equal(await sendCard({ reply: async (...args) => { assert.deepEqual(args, ['test', 'Hola', m]); return 'sent' } }, m, { body: 'Hola' }), 'sent')
  await assert.rejects(sendCard({ reply: async () => { throw Error('offline') } }, m, { body: 'Hola' }))
})

test('only buffers with RIFF and WEBP signatures are accepted', () => {
  assert.equal(isWebpBuffer(Buffer.from('RIFF0000WEBP')), true)
  for (const invalid of [Error('WEBP'), 'WEBP', Buffer.from('WEBP'), Buffer.from('xxxx0000WEBP'), null])
    assert.equal(isWebpBuffer(invalid), false)
})

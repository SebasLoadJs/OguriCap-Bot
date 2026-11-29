import test from 'node:test'
import assert from 'node:assert/strict'
import { buildQuickReplies, buildLinkButton, sendMediaCarousel, interactiveEnabled } from '../lib/oguri-interactive.js'
import { probeMediaHeaders, sendMediaCard } from '../lib/media-card.js'

test('quick replies validate identifiers and secure links', () => {
  assert.deepEqual(JSON.parse(buildQuickReplies([{ title: 'Menú', id: '#menu' }])[0].buttonParamsJson), { display_text: 'Menú', id: '#menu' })
  assert.throws(() => buildQuickReplies([{ title: 'x', id: 'x' }, { title: 'y', id: 'x' }]))
  assert.throws(() => buildLinkButton({ title: 'x', url: 'http://example.com' }))
  assert.equal(buildLinkButton({ title: 'Canal', url: 'https://example.com' }).name, 'cta_url')
  assert.equal(interactiveEnabled({ subbotRuntimeConfig: { interactiveMenus: false } }, {}), false)
})

test('carousel adapter uses existing socket helper signature and preserves text fallback', async () => {
  const cards = ['A','B'].map(name => ({ text: name, image: Buffer.from('image'), actions: [{ title: 'Ver', id: '#menu' }] }))
  const m = { chat: 'chat' }, sent = []
  const conn = { sendCarousel: async (...args) => { assert.equal(args[0], 'chat'); assert.equal(args[4].length, 2); assert.equal(args[5], m); throw Error('unsupported') },
    sendMessage: async (chat, payload) => { sent.push(payload) } }
  await sendMediaCarousel(conn, m, { text: 'Resultados', cards })
  assert.match(sent[0].text, /Resultados[\s\S]*A[\s\S]*B/)
})

test('range probe never consumes unbounded response and always destroys body', async () => {
  let destroyed = false
  const response = { ok: true, status: 200, headers: new Map([['content-type','video/mp4'],['content-length','999999999']]),
    body: { destroy() { destroyed = true } }, arrayBuffer() { assert.fail('body consumed') } }
  assert.deepEqual(await probeMediaHeaders('https://example.com', { fetcher: async () => response }), { contentType: 'video/mp4', totalBytes: 999999999 })
  assert.equal(destroyed, true)
  response.status = 206
  assert.equal((await probeMediaHeaders('https://example.com', { fetcher: async () => response })).totalBytes, null)
  assert.deepEqual(await probeMediaHeaders('https://example.com', { fetcher: async () => { throw Error('offline') } }), { contentType: null, totalBytes: null })
})

test('failed thumbnail sends text instead of interrupting command', async () => {
  const sent = []
  await sendMediaCard({ sendMessage: async (chat, payload) => { sent.push(payload); if (payload.image) throw Error('missing') } }, { chat: 'chat' },
    { name: 'Track', thumbnail: 'https://example.com/cover.jpg' })
  assert.equal(sent.length, 2)
  assert.match(sent[1].text, /Track/)
})

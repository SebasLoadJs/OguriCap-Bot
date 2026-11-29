import test from 'node:test'
import assert from 'node:assert/strict'
import { buildDynamicMenu, renderDynamicHome, renderDynamicCategory } from '../lib/dynamic-menu.js'
import { buildSelectButton, sendInteractiveList } from '../lib/oguri-interactive.js'
import menuHandler, { menuCategories } from '../plugins/main-menu.js'
const plugin = meta => Object.assign(() => {}, meta)

test('dynamic menus use real aliases, exclude disabled and group plugins by feature', () => {
  const entries = buildDynamicMenu({
    'downloads-play.js': plugin({ command: ['play','yta'], help: ['play <canción>', 'missing'], tags: ['descargas'] }),
    'tools-sticker.js': plugin({ command: ['s','sticker'], help: ['sticker'], tags: ['sticker'] }),
    'off.js': plugin({ command: 'off', tags: ['tools'] }),
    'owner.js': plugin({ command: 'secret', owner: true })
  }, { 'off.js': { disabled: true } })
  assert.equal(entries.downloads[0].usage, 'play <canción>')
  assert.deepEqual(entries.downloads.map(item => item.name), ['play', 'yta'])
  assert.deepEqual(entries.stickers.map(item => item.name), ['s', 'sticker'])
  assert.equal(entries.utils, undefined)
  const home = renderDynamicHome({ categories: entries, definitions: menuCategories, prefix: '.', botname: 'OguriCap', sender: '1' })
  assert.match(home.text, /\.menu downloads/)
  assert.doesNotMatch(home.text, /\.menu gacha/)
  assert.equal(JSON.parse(home.buttons[0].buttonParamsJson).sections[0].rows.length, 2)
})

test('large categories are paginated with text navigation', () => {
  const entries = Array.from({ length: 25 }, (_, i) => ({ name: 'cmd'+i, usage: 'cmd'+i, aliases: [] }))
  const text = renderDynamicCategory({ entries, label: 'Tools', category: 'utils', prefix: '#', page: 2 })
  assert.match(text, /Página 2\/3/)
  assert.match(text, /#cmd12\*/)
  assert.doesNotMatch(text, /#cmd0\*/)
  assert.match(text, /#menu utils 3/)
})

test('interactive list validates rows and falls back to readable text', async () => {
  const buttons = buildSelectButton({ rows: [{ id: '#menu', title: 'Menu' }] })
  assert.throws(() => buildSelectButton({ rows: [{ id: 'a', title: 'A' }, { id: 'a', title: 'B' }] }))
  const sent = []
  const conn = { sendMessage: async (chat, payload) => {
    sent.push(payload)
    if (payload.interactiveButtons) throw Error('Unsupported')
  } }
  await sendInteractiveList(conn, { chat: 'test' }, { text: '#menu', buttons })
  assert.equal(sent.length, 2)
  assert.deepEqual(sent[1], { text: '#menu', mentions: [] })
  sent.length = 0
  await sendInteractiveList(conn, { chat: 'test' }, { text: '#menu', buttons, enabled: false })
  assert.equal(sent.length, 1)
})

test('real menu handler uses live catalog rather than the static template', async () => {
  const sent = []
  const conn = { user: { jid: '1@s.whatsapp.net' }, sendMessage: async (chat, payload) => { sent.push(payload) } }
  global.conn = conn
  global.plugins = { 'downloads-play.js': plugin({ command: ['play'], help: ['play'], tags: ['descargas'] }) }
  global.db = { data: { users: {}, settings: { '1@s.whatsapp.net': { interactiveMenus: false } } } }
  global.banner = ''
  const m = { chat: 'test', sender: '2@s.whatsapp.net' }
  try {
    await menuHandler(m, { conn, usedPrefix: '#', args: ['downloads'] })
    assert.match(sent[0].text, /#play/)
    assert.doesNotMatch(sent[0].text, /#ytmp4/)
    await menuHandler(m, { conn, usedPrefix: '#', args: [] })
    assert.ok(!sent[1].interactiveButtons)
    assert.match(sent[1].text, /#menu downloads/)
  } finally { delete global.plugins }
})

test('plugins with multiple distinct commands never lose entries', () => {
  const names = Array.from({ length: 25 }, (_, i) => 'item' + String(i).padStart(2, '0'))
  const result = buildDynamicMenu({ 'tools-example.js': plugin({ command: names, help: names }) })
  assert.deepEqual(result.utils.map(item => item.name), names)
  const text = [1, 2, 3].map(page => renderDynamicCategory({
    entries: result.utils, label: 'Tools', category: 'utils', prefix: '#', page
  })).join('\n')
  for (const name of names) assert.ok(text.includes('#' + name + '*'), name)
})

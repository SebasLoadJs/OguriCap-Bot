import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPublicCommandCatalog, searchCommands } from '../lib/command-catalog.js'

const plugin = meta => Object.assign(() => {}, meta)

test('catalog uses executable aliases and filters unavailable or private plugins', () => {
  const registry = {
    'stick.js': plugin({ command: ['s', 'sticker'], help: ['sticker <imagen>', 'missing'], tags: ['sticker'] }),
    'anime.js': plugin({ command: /^anime(info)?$/g, help: ['animeinfo'], tags: ['anime'] }),
    'off.js': plugin({ command: 'off', disabled: true }),
    'owner.js': plugin({ command: 'exec', owner: true }),
    'adult.js': plugin({ command: 'adult', tags: ['nsfw'] }),
    'panel-off.js': plugin({ command: 'paneloff' }),
    'special.js': plugin({ command: 'special', customPrefix: /^>/ })
  }
  const catalog = buildPublicCommandCatalog(registry, { 'panel-off.js': { disabled: true } })
  assert.deepEqual(catalog.map(x => x.name), ['animeinfo', 's', 'sticker'])
  assert.equal(searchCommands(catalog, 'stícker')[0].name, 'sticker')
  assert.equal(searchCommands(catalog, 'anime')[0].name, 'animeinfo')
  assert.deepEqual(searchCommands(catalog, ''), [])
})

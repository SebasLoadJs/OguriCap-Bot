import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { auditPlugins } from '../scripts/audit-plugins.mjs'
import { connectedAccount } from '../src/core/logging/logger.js'
import { formatJidFallbackLabel } from '../lib/chat-targets.js'

test('plugin inventory has zero broken relative imports, stateful command regexes, or duplicate command aliases', () => {
  const result = auditPlugins(process.cwd())
  assert.ok(result.summary.total >= 150)
  assert.equal(result.summary.brokenImports, 0)
  assert.equal(result.summary.statefulRegexes, 0)
  assert.deepEqual(result.collisions, [])
})

test('connectedAccount preserves international WhatsApp phone and pushname and never treats @lid as phone', () => {
  const main = connectedAccount({
    user: { id: '5491122334455:12@s.whatsapp.net', name: 'Oguri Bot' },
  })
  assert.equal(main.phone, '+5491122334455')
  assert.equal(main.pushname, 'Oguri Bot')

  const lidOnly = connectedAccount({
    user: { id: '123456789012345@lid', name: 'Usuario LID' },
  })
  assert.equal(lidOnly.phone, undefined)
  assert.equal(lidOnly.pushname, 'Usuario LID')
})

test('formatJidFallbackLabel formats @s.whatsapp.net numbers without formatting @lid as a phone number', () => {
  const intl = formatJidFallbackLabel('5215512345678@s.whatsapp.net')
  assert.equal(intl.includes('@'), false)
  assert.ok(intl.startsWith('+52'))

  const lid = formatJidFallbackLabel('198765432109876@lid')
  assert.equal(lid, '198765432109876')
})

test('profile-profile safely reads user record before initialization', () => {
  const src = fs.readFileSync(new URL('../plugins/profile-profile.js', import.meta.url), 'utf8')
  assert.equal(src.includes('global.db.data.users[userId].name'), false)
})

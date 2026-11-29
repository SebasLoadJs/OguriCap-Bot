import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../plugins/tools-chagpt.js'

test('all advertised AI commands are registered', () => {
  for (const command of handler.help) {
    assert.ok(handler.command.includes(command), `Missing command: ${command}`)
  }
})

for (const command of ['iavoz', 'aivoz', 'vozia']) {
  test(`${command} requests a prompt without calling a provider`, async () => {
    const replies = []
    const m = { chat: 'test-chat', sender: 'test-sender' }
    const conn = {
      getName: () => 'Test',
      reply: async (...args) => { replies.push(args) },
      sendMessage: async () => assert.fail('Unexpected outgoing message')
    }
    await handler(m, { conn, command, text: '' })
    assert.equal(replies.length, 1)
    assert.equal(replies[0][0], m.chat)
    assert.match(replies[0][1], /inteligencia artificial con voz/)
  })
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { matchCommandPrefix, processMessageBatch, commandMatches, parseCommand } from '../lib/command-dispatch.js'

test('selects the first matching prefix rather than the first configured prefix', () => {
  assert.equal(matchCommandPrefix(['!', '#', /^\./], '#menu')[0][0], '#')
  assert.equal(matchCommandPrefix(['!', '#', /^\./], '.menu')[0][0], '.')
  assert.deepEqual(matchCommandPrefix(['!', '#'], 'hello'), [null, null])
})

test('literal prefixes are escaped and regular expressions are stateless', () => {
  assert.equal(matchCommandPrefix('.*', '.*menu')[0][0], '.*')
  assert.deepEqual(matchCommandPrefix('.*', 'hello'), [null, null])
  const prefix = /^#/g
  for (let i = 0; i < 3; i++) assert.equal(matchCommandPrefix(prefix, '#menu')[0][0], '#')
  assert.equal(prefix.lastIndex, 0)
})

test('processes every message in order even after a message fails', async () => {
  const seen = [], errors = []
  const update = { type: 'notify', messages: [{ id: 1 }, null, { id: 2 }, { id: 3 }] }
  await processMessageBatch(update, async (single, message) => {
    assert.equal(single.type, 'notify')
    assert.deepEqual(single.messages, [message])
    seen.push(message.id)
    if (message.id === 2) throw new Error('failed message')
  }, error => errors.push(error.message))
  assert.deepEqual(seen, [1, 2, 3])
  assert.deepEqual(errors, ['failed message'])
  await processMessageBatch({}, () => assert.fail('invalid update'))
})

test('prefixes must begin the message and command regexes never retain state',()=>{
 assert.equal(parseCommand('#','hello #ping'),null)
 assert.equal(parseCommand(/#/,'hello #ping'),null)
 assert.deepEqual(parseCommand('#','#PING\tfoo   bar').args,['foo','bar'])
 const pattern=/^ping$/g
 for(let i=0;i<3;i++)assert.equal(commandMatches([pattern],'ping'),true)
 assert.equal(pattern.lastIndex,0)
 assert.equal(commandMatches('ping','pingx'),false)
})

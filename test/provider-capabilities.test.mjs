import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchProviderMedia, melodiaSource } from '../lib/provider-media.js'
import { buildPoll, buildEvent, inspectWhatsAppCapabilities } from '../lib/wa-capabilities.js'

// A tiny valid PNG; type detection is exercised rather than trusting HTTP headers.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aB9sAAAAASUVORK5CYII=', 'base64')
test('provider rejects HTML and falls back without leaking primary credentials', async () => {
  const calls = []
  const sources = [...melodiaSource({ url: 'https://primary.example', key: 'private' }, '/media', { text: 'hello' }),
    { url: 'https://fallback.example/media' }]
  const result = await fetchProviderMedia(sources, { client: { get: async (url, opts) => {
    calls.push({ url, opts })
    return { data: calls.length === 1 ? Buffer.from('<html>error</html>') : png }
  } } })
  assert.deepEqual(result, png)
  assert.equal(calls[0].opts.params.apikey, 'private')
  assert.equal(calls[1].opts.params, undefined)
  assert.equal(calls[0].opts.maxRedirects, 0)
  assert.equal(calls[0].opts.timeout, 20000)
})
test('media limits and missing providers fail safely', async () => {
  await assert.rejects(fetchProviderMedia([], {}), /proveedor/)
  await assert.rejects(fetchProviderMedia([{url:'https://test.example'}], { maxBytes: 1, client: { get: async () => ({data:png}) } }), /proveedor/)
})
test('polls and future events validate inputs', () => {
  assert.deepEqual(buildPoll('¿Qué jugamos?', ['Anime','Música']), {poll:{name:'¿Qué jugamos?',values:['Anime','Música'],selectableCount:1}})
  assert.throws(() => buildPoll('Test',['A','a']))
  assert.throws(() => buildPoll('Test',['A','B'],3))
  assert.equal(buildEvent('Reunión','Comunidad',2000,1000000).event.startTime,2000)
  assert.throws(() => buildEvent('Reunión','',1000,1000000))
  assert.equal(inspectWhatsAppCapabilities(null).liveDeliveryVerified,false)
})

test('protocol probes reject unsupported nested interactive formats', () => {
  const codec = {
    fromObject: value => value,
    encode: () => ({ finish: () => Buffer.from([1]) }),
    decode: () => ({ interactiveMessage: {} })
  }
  const result = inspectWhatsAppCapabilities({ Message: codec })
  assert.equal(result.nativeFlow, false)
  assert.equal(result.carousel, false)
})
test('protocol probes verify nested payloads survive the actual Baileys codec', async () => {
  const { proto } = await import('baileys')
  const result = inspectWhatsAppCapabilities(proto)
  assert.equal(result.nativeFlow, true)
  assert.equal(result.carousel, true)
  assert.equal(result.liveDeliveryVerified, false)
})

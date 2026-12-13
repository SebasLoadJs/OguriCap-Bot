import test from 'node:test'
import assert from 'node:assert/strict'
import { createMusicMediaPreparer } from '../lib/music-media.js'

const track = { videoId: 'AAAAAAAAAAA', url: 'http://untrusted.invalid/', title: 'Test' }
const audio = Buffer.from('synthetic audio fixture')
const read = async stream => { const chunks = []; for await (const chunk of stream) chunks.push(chunk); return Buffer.concat(chunks) }
const factory = (stream, options) => ({ stream, options, destroy: () => stream.destroy() })
const signal = () => new AbortController().signal

test('cache hit uses only the canonical ID and does not fetch again', async () => {
 const prepare = createMusicMediaPreparer({ cache: { get: async id => { assert.equal(id, track.videoId); return audio } }, resolveAudio: () => assert.fail('unexpected provider call'), createAudioResource: factory })
 const resource = await prepare(track, { signal: signal() })
 assert.deepEqual(await read(resource.stream), audio)
 assert.equal(resource.options.inlineVolume, true)
 assert.deepEqual(resource.options.metadata, { videoId: track.videoId })
})

test('cache miss uses the injected authorized resolver, not the user URL', async () => {
 const prepare = createMusicMediaPreparer({ cache: { get: async () => null }, resolveAudio: async (id, options) => { assert.equal(id, track.videoId); assert.equal(options.signal.aborted, false); assert.equal(options.maxBytes, 16 * 1024 * 1024); return audio }, createAudioResource: factory })
 const resource = await prepare(track, { signal: signal() })
 assert.deepEqual(await read(resource.stream), audio)
})

test('invalid ID, missing media and oversized buffers fail without constructing a resource', async () => {
 const prepare = createMusicMediaPreparer({ cache: { get: async () => null }, maxBytes: 4, createAudioResource: () => assert.fail('unexpected resource') })
 await assert.rejects(prepare({ videoId: 'bad' }, { signal: signal() }), /Invalid video ID/)
 await assert.rejects(prepare(track, { signal: signal() }), /Audio unavailable/)
 const oversized = createMusicMediaPreparer({ cache: { get: async () => audio }, maxBytes: 4, createAudioResource: () => assert.fail('unexpected resource') })
 await assert.rejects(oversized(track, { signal: signal() }), /Audio exceeds limit/)
})

test('cancellation rejects promptly and ignores late provider results', async () => {
 const abort = new AbortController()
 let complete, providerSignal
 const pending = new Promise(resolve => { complete = resolve })
 const prepare = createMusicMediaPreparer({ cache: { get: async () => null }, resolveAudio: (id, options) => { providerSignal = options.signal; return pending }, createAudioResource: () => assert.fail('unexpected resource') })
 const opening = prepare(track, { signal: abort.signal })
 await new Promise(resolve => setImmediate(resolve))
 abort.abort()
 await assert.rejects(opening, { name: 'AbortError' })
 assert.equal(providerSignal.aborted, true)
 complete(audio)
 await new Promise(resolve => setImmediate(resolve))
})

test('deadline aborts lookup even when the cache is unresponsive', async () => {
 const prepare = createMusicMediaPreparer({ cache: { get: () => new Promise(() => {}) }, timeoutMs: 10, createAudioResource: () => assert.fail('unexpected resource') })
 await assert.rejects(prepare(track, { signal: signal() }), /Audio preparation timed out/)
})

test('factory error destroys the source stream', async () => {
 let source
 const prepare = createMusicMediaPreparer({ cache: { get: async () => audio }, createAudioResource: stream => { source = stream; throw Error('factory failure') } })
 await assert.rejects(prepare(track, { signal: signal() }), /factory failure/)
 assert.equal(source.destroyed, true)
})

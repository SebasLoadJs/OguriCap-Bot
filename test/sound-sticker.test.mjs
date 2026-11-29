import test from 'node:test'
import assert from 'node:assert/strict'
import { supportsNativeSoundSticker, prepareSoundStickerMedia } from '../lib/sound-sticker.js'
import { isWebpBuffer } from '../lib/sticker-validation.js'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

test('requires both wrapper and nested audio to survive protobuf round trip', () => {
  const codec = { fromObject: value => value, encode: value => ({ finish: () => value }), decode: value => value }
  assert.equal(supportsNativeSoundSticker({ Message: codec }), true)
  assert.equal(supportsNativeSoundSticker({ Message: { ...codec, decode: () => ({}) } }), false)
  assert.equal(supportsNativeSoundSticker(null), false)
})

test('invalid media and intervals are rejected before conversion', async () => {
  await assert.rejects(prepareSoundStickerMedia(null), /Invalid sound sticker input/)
  await assert.rejects(prepareSoundStickerMedia(Buffer.from('x'), { seconds: 6 }), /Invalid sound sticker interval/)
})

test('experimental sound sticker media converts a generated fixture', async t => {
  const exec = promisify(execFile)
  try { await exec('ffmpeg', ['-version']) }
  catch { if (process.env.CI) assert.fail('FFmpeg required in CI'); t.skip('FFmpeg not installed'); return }
  const { stdout } = await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error',
    '-f', 'lavfi', '-i', 'testsrc2=size=160x90:rate=12',
    '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000',
    '-t', '0.8', '-c:v', 'libx264', '-c:a', 'aac', '-f', 'matroska', 'pipe:1'],
    { encoding: 'buffer', maxBuffer: 2 * 1024 * 1024, timeout: 30000 })
  const result = await prepareSoundStickerMedia(stdout, { seconds: 1 })
  assert.ok(isWebpBuffer(result.sticker))
  assert.ok(result.audio.includes(Buffer.from('OpusHead')))
})

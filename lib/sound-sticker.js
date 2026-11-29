import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isWebpBuffer } from './sticker-validation.js'

const exec = promisify(execFile)
export const SOUND_STICKER_LIMITS = Object.freeze({ seconds: 5, inputBytes: 20 * 1024 * 1024, stickerBytes: 1000000, audioBytes: 256 * 1024 })

// A successful local protobuf round trip is a prerequisite, not proof of WhatsApp delivery.
export function supportsNativeSoundSticker(proto) {
  const Message = proto?.Message
  for (const field of ['soundStickerMessage','audioStickerMessage']) {
    try {
      const sample = Message.fromObject({ [field]: { message: {
        stickerMessage: { isAnimated: true, audioMessage: { mimetype: 'audio/ogg; codecs=opus', seconds: 1 } }
      } } })
      const decoded = Message.decode(Message.encode(sample).finish())
      const audio = decoded[field]?.message?.stickerMessage?.audioMessage
      if (audio?.seconds === 1 && audio.mimetype === 'audio/ogg; codecs=opus') return true
    } catch { /* unsupported codec or field */ }
  }
  return false
}

// Experimental media preparation only. Never monkey-patch Baileys or send automatically.
export async function prepareSoundStickerMedia(buffer, { ffmpeg = 'ffmpeg', start = 0, seconds = 5 } = {}) {
  if (!Buffer.isBuffer(buffer) || !buffer.length || buffer.length > SOUND_STICKER_LIMITS.inputBytes)
    throw new Error('Invalid sound sticker input')
  if (!Number.isFinite(start) || start < 0 || !Number.isFinite(seconds) || seconds <= 0 || seconds > SOUND_STICKER_LIMITS.seconds)
    throw new Error('Invalid sound sticker interval')
  const dir = await mkdtemp(join(tmpdir(), 'oguri-sound-'))
  const input = join(dir, 'input.bin'), webp = join(dir, 'sticker.webp'), ogg = join(dir, 'audio.ogg')
  const run = args => exec(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-nostdin', '-protocol_whitelist', 'file,pipe',
    '-ss', String(start), '-i', input, '-t', String(seconds), ...args], { timeout: 30000, maxBuffer: 1024 * 1024 })
  try {
    await writeFile(input, buffer)
    for (const quality of [70, 45, 25]) {
      await run(['-map', '0:v:0', '-an', '-vf', 'fps=12,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=white@0.0',
        '-c:v', 'libwebp', '-quality', String(quality), '-loop', '0', '-y', webp])
      const sticker = await readFile(webp)
      if (!isWebpBuffer(sticker) || sticker.length > SOUND_STICKER_LIMITS.stickerBytes) continue
      await run(['-map', '0:a:0', '-vn', '-c:a', 'libopus', '-b:a', '32k', '-ac', '1', '-ar', '48000', '-f', 'ogg', '-y', ogg])
      const audio = await readFile(ogg)
      if (audio.length > SOUND_STICKER_LIMITS.audioBytes || audio.toString('ascii', 0, 4) !== 'OggS' ||
          !audio.includes(Buffer.from('OpusHead'))) throw new Error('Invalid sticker audio')
      return { sticker, audio }
    }
    throw new Error('Sound sticker exceeds output limits')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

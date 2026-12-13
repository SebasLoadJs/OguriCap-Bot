import { EventEmitter } from 'node:events'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { loadMusicVoip } from '../lib/music-voip-runtime.js'
import { createMusicLiveService } from '../lib/music-live-service.js'

// A 240 ms synthetic mono WAV; no external media, account or network call.
const samples = 3840
const wav = Buffer.alloc(44 + samples * 2)
wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8)
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22)
wav.writeUInt32LE(16000, 24); wav.writeUInt32LE(32000, 28)
wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36)
wav.writeUInt32LE(samples * 2, 40)
for (let i = 0; i < samples; i++) wav.writeInt16LE(Math.round(3000 * Math.sin(i * Math.PI / 20)), 44 + i * 2)

const api = await loadMusicVoip({ enabled: true })
const call = new EventEmitter()
call.status = 'active'
let frames = 0, nonzero = false, subscriptions = 0
// Test sink only: exercises the upstream player, not signaling or native relay I/O.
call.subscribe = player => {
 const sink = { ready: () => call.status === 'active', writeFrame(frame) {
  assert.equal(frame.length, 960)
  frames++; nonzero ||= frame.some(sample => sample !== 0)
 } }
 player.subscribe(sink); subscriptions++
 let closed = false
 return { unsubscribe() { if (!closed) { closed = true; subscriptions--; player.unsubscribe(sink) } } }
}
call.hangup = async () => { call.status = 'ended'; call.emit('ended') }
const scope = { accountId: 'offline-test', actorId: '123@lid', chatId: '123@lid', consent: true }
const service = createMusicLiveService({ enabled: true, place: async () => call,
 cache: { get: async () => wav }, createAudioResource: api.createAudioResource,
 createAudioPlayer: api.createAudioPlayer })
try {
 await service.play(scope, { videoId: 'AAAAAAAAAAA', title: 'Synthetic PCM' })
 const deadline = Date.now() + 10000
 while (service.status(scope)?.state !== 'idle' && Date.now() < deadline) await delay(20)
 assert.equal(service.status(scope)?.state, 'idle')
 assert.ok(frames >= 4 && nonzero, 'FFmpeg must deliver nonzero PCM frames')
 assert.equal(subscriptions, 0)
 await service.leave(scope)
 assert.equal(call.status, 'ended')
 assert.equal(service.status(scope), null)
 console.log(JSON.stringify({ ffmpegDecoded: true, pcmFrames: frames, naturalCompletion: true, cleanup: true, liveCallVerified: false }))
} finally { await service.shutdown() }

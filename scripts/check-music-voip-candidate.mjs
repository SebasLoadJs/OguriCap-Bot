import { loadMusicVoip } from '../lib/music-voip-runtime.js'
import { spawnSync } from 'node:child_process'

// Offline smoke test: no socket, pairing, credentials or calls are created.
const api = await loadMusicVoip({ enabled: true })
const relay = await import('node-datachannel')
if (typeof (relay.PeerConnection ?? relay.default?.PeerConnection) !== 'function') throw new Error('Native relay export missing')
const ffmpeg = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8', timeout: 10000 })
if (ffmpeg.error || ffmpeg.status !== 0) throw new Error('FFmpeg unavailable')
const player = api.createAudioPlayer()
if (player.state.status !== 'idle' || typeof player.pause !== 'function' || typeof player.unpause !== 'function' || typeof player.stop !== 'function') throw new Error('Invalid audio player contract')
console.log(JSON.stringify({ imports: true, nativeRelay: true, ffmpeg: true, playerContract: true, livePairingVerified: false, liveCallVerified: false }, null, 2))

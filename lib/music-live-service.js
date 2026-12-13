import { createMusicSessions } from './music-sessions.js'
import { createMusicCalls } from './music-calls.js'
import { createMusicPlayback } from './music-playback.js'
import { createMusicMediaPreparer } from './music-media.js'
import { createVoipAudioAdapter } from './music-voip-adapter.js'

// One instance per process, with trusted factories and authenticated normalized scopes.
// Disabled by default; this module neither imports VoIP nor registers commands.
export function createMusicLiveService({ enabled = false, place, cache, resolveAudio, createAudioPlayer, createAudioResource, maxSessions = 1, maxTracks = 100, callTimeoutMs = 30000, mediaTimeoutMs = 60000 } = {}) {
 let shuttingDown = false
 let calls
 if (enabled === true) {
  if (typeof createAudioPlayer !== 'function') throw new TypeError('Missing audio player factory')
  const sessions = createMusicSessions({ maxSessions, maxTracks })
  const prepareResource = createMusicMediaPreparer({ cache, resolveAudio, createAudioResource, timeoutMs: mediaTimeoutMs })
  calls = createMusicCalls({ sessions, place, timeoutMs: callTimeoutMs, createPlayback: ({ call, queue }) => {
   const player = createMusicPlayback({ queue, open: createVoipAudioAdapter({ call, createAudioPlayer, prepareResource }) })
   function snapshot() {
    const { current, pending, repeat, state, cleanupFailed } = player.snapshot()
    return { current: current?.track ?? null, pending, repeat, state, cleanupFailed }
   }
   return Object.freeze({
    async enqueue(track) { queue.add(track); await player.start(); return snapshot() },
    snapshot, pause: player.pause, resume: player.resume, skip: player.skip, stop: player.stop,
    repeat: queue.setRepeat,
    close() {
     player.close()
     if (player.snapshot().cleanupFailed) throw new Error('Playback cleanup failed')
    }
   })
  } })
 }
 function available() {
  if (shuttingDown) throw new Error('Music service shutdown')
  if (!calls) throw new Error('Oguri Live disabled')
  return calls
 }
 function active(scope) {
  const playback = available().get(scope)
  if (!playback) throw new Error('No active music session')
  return playback
 }
 return Object.freeze({
  async play(scope, track) {
   const manager = available()
   if (!/^[A-Za-z0-9_-]{11}$/.test(String(track?.videoId ?? ''))) throw new Error('Invalid video ID')
   const playback = await manager.start(scope)
   return playback.enqueue(track)
  },
  async enqueue(scope, track) { return active(scope).enqueue(track) },
  status: scope => calls?.get(scope)?.snapshot() ?? null,
  pause: scope => active(scope).pause(),
  resume: scope => active(scope).resume(),
  skip: scope => active(scope).skip(),
  stop: scope => active(scope).stop(),
  repeat: (scope, mode) => active(scope).repeat(mode),
  async leave(scope) { return calls ? calls.close(scope) : false },
  async closeAccount(accountId) { return calls ? calls.closeAccount(accountId) : [] },
  async shutdown() { shuttingDown = true; return calls ? calls.closeAll() : [] }
 })
}

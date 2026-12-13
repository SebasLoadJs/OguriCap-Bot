// Adapter for an already active, authorized Baileys VoIP call. No imports of the
// optional VoIP package: inject its factories after transport compatibility tests.
// prepareResource must return a fresh AudioResource from validated media, honor
// cancellation/timeouts and clean up on rejection. Do not pass raw user URLs to FFmpeg.
export function createVoipAudioAdapter({ call, createAudioPlayer, prepareResource, onCallbackError = error => console.warn('[MUSIC_VOIP_CALLBACK]', error?.name || 'Error') }) {
 if (!call || typeof call.subscribe !== 'function' || typeof createAudioPlayer !== 'function' || typeof prepareResource !== 'function') throw new TypeError('Invalid VoIP audio adapter')
 return async function open(track, { signal, onEnd, onError }) {
  signal.throwIfAborted()
  if (call.status !== 'active') throw new Error('An active call is required')
  const resource = await prepareResource(track, { signal })
  let player, subscription, closed = false, scheduled = false, failed = false, cleanupError
  function stop() {
   if (closed) { if (cleanupError) throw cleanupError; return }
   closed = true
   signal.removeEventListener('abort', abort)
   const errors = []
   const attempt = fn => { try { fn() } catch (error) { errors.push(error) } }
   if (player) {
    attempt(() => player.off('idle', idle))
    attempt(() => player.off('error', failure))
    attempt(() => player.stop())
   }
   if (subscription) attempt(() => subscription.unsubscribe())
   attempt(() => resource.destroy())
   if (errors.length) { cleanupError = new AggregateError(errors, 'VoIP audio cleanup failed'); throw cleanupError }
  }
  function abort() { try { stop() } catch { /* retained for the controller's explicit stop */ } }
  function notify() {
   if (closed || scheduled) return
   scheduled = true
   // Official AudioPlayer can emit idle followed by error in the same tick.
   queueMicrotask(() => {
    if (closed) return
    const natural = !failed && !resource.error && resource.ended === true
    try { stop() } catch { failed = true }
    Promise.resolve().then(() => (natural && !failed ? onEnd : onError)()).catch(onCallbackError)
   })
  }
  function idle() { notify() }
  function failure() { failed = true; notify() }
  try {
   signal.throwIfAborted()
   if (call.status !== 'active') throw new Error('An active call is required')
   player = createAudioPlayer({ behaviors: { noSubscriber: 'pause' } })
   player.on('idle', idle)
   player.on('error', failure)
   subscription = call.subscribe(player)
   signal.addEventListener('abort', abort, { once: true })
   signal.throwIfAborted()
   player.play(resource)
   return Object.freeze({
    pause: () => !closed && player.pause(),
    resume: () => !closed && player.unpause(),
    stop
   })
  } catch (error) {
   try { stop() } catch (cleanup) { throw new AggregateError([error, cleanup], 'VoIP setup and cleanup failed') }
   throw error
  }
 }
}

// One controller per authorized session. open() must honor AbortSignal, clean up on
// rejection and return resource-scoped, synchronous pause/resume/stop methods.
// A late handle's stop must never stop a newer resource on a shared transport.
export function createMusicPlayback({ queue, open }) {
 if (!queue || typeof open !== 'function') throw new TypeError('Expected queue and playback adapter')
 let active = null, state = 'idle', closed = false, cleanupFailed = false
 function dispose(handle) {
  if (!handle) return
  try { handle.stop() } catch { cleanupFailed = true }
 }
 function detach() {
  const previous = active
  active = null
  if (previous) {
   previous.abort.abort()
   dispose(previous.handle)
  }
 }
 async function launch(current) {
  if (closed) return
  if (cleanupFailed) { queue.stop(); state = 'idle'; return }
  if (!current) { state = 'idle'; return }
  const slot = { current, abort: new AbortController(), handle: null }
  active = slot
  state = 'loading'
  async function advance(natural) {
   if (active !== slot || closed) return
   detach()
   await launch(natural ? queue.finish(current.token) : queue.fail(current.token))
  }
  try {
   const handle = await open(current.track, {
    signal: slot.abort.signal,
    onEnd: () => advance(true), onError: () => advance(false)
   })
   if (active !== slot || closed) { dispose(handle); return }
   if (!handle || ['pause', 'resume', 'stop'].some(method => typeof handle[method] !== 'function')) {
    dispose(handle)
    await advance(false)
    return
   }
   slot.handle = handle
   state = 'playing'
  } catch { await advance(false) }
 }
 async function start() {
  if (closed) throw new Error('Playback closed')
  if (cleanupFailed) throw new Error('Playback cleanup failed')
  if (active) return
  await launch(queue.start())
 }
 async function skip() {
  if (closed || !active) return
  detach()
  await launch(queue.skip())
 }
 function control(from, to, method) {
  if (closed || state !== from || !active?.handle) return false
  const slot = active
  try {
   if (slot.handle[method]() !== true || active !== slot) return false
   state = to
   return true
  } catch { return false }
 }
 function stop() {
  if (closed) return
  detach()
  queue.stop()
  state = 'idle'
 }
 function close() {
  if (closed) return
  stop()
  closed = true
  state = 'closed'
 }
 return Object.freeze({
  start, skip, stop, close,
  pause: () => control('playing', 'paused', 'pause'),
  resume: () => control('paused', 'playing', 'resume'),
  snapshot: () => ({ ...queue.snapshot(), state, cleanupFailed })
 })
}

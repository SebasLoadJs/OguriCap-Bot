import { Readable } from 'node:stream'

// The cache and optional resolver must provide trusted, validated audio bytes.
// Never forward a track's arbitrary URL to FFmpeg. The resolver owns its own
// download limits, cancellation, format validation and cleanup.
export function createMusicMediaPreparer({ cache, createAudioResource, resolveAudio, maxBytes = 16 * 1024 * 1024, timeoutMs = 60000 }) {
 if (typeof cache?.get !== 'function' || typeof createAudioResource !== 'function' || (resolveAudio != null && typeof resolveAudio !== 'function')) throw new TypeError('Invalid music media dependencies')
 if (!Number.isInteger(maxBytes) || maxBytes < 1 || maxBytes > 16 * 1024 * 1024) throw new RangeError('Invalid audio limit')
 if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 180000) throw new RangeError('Invalid preparation timeout')
 return async function prepareResource(track, { signal }) {
  const id = String(track?.videoId ?? '')
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) throw new Error('Invalid video ID')
  signal.throwIfAborted()
  const controller = new AbortController()
  const abort = () => controller.abort(signal.reason)
  signal.addEventListener('abort', abort, { once: true })
  const timer = setTimeout(() => controller.abort(new Error('Audio preparation timed out')), timeoutMs)
  let rejectAbort
  const cancelled = new Promise((_, reject) => { rejectAbort = () => reject(controller.signal.reason) })
  controller.signal.addEventListener('abort', rejectAbort, { once: true })
  try {
   const work = (async () => {
    let bytes = await cache.get(id)
    controller.signal.throwIfAborted()
    if (bytes == null && resolveAudio) bytes = await resolveAudio(id, { signal: controller.signal, maxBytes })
    controller.signal.throwIfAborted()
    if (!Buffer.isBuffer(bytes) || bytes.length === 0) throw new Error('Audio unavailable')
    if (bytes.length > maxBytes) throw new Error('Audio exceeds limit')
    return bytes
   })()
   const bytes = await Promise.race([work, cancelled])
   controller.signal.throwIfAborted()
   const source = Readable.from([bytes], { objectMode: false })
   try { return createAudioResource(source, { inlineVolume: true, metadata: { videoId: id } }) }
   catch (error) { source.destroy(); throw error }
  } finally {
   clearTimeout(timer)
   signal.removeEventListener('abort', abort)
   controller.signal.removeEventListener('abort', rejectAbort)
  }
 }
}

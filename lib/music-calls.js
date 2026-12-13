// Private-call lifecycle. Use a single registry per process and trusted, normalized
// account/chat/actor IDs from the authenticated command context, never arbitrary input.
// place(accountId, target) must select the matching authenticated CallManager.
export function createMusicCalls({ sessions, place, createPlayback, timeoutMs = 30000 }) {
 if (!sessions || typeof place !== 'function' || typeof createPlayback !== 'function') throw new TypeError('Invalid call dependencies')
 if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120000) throw new RangeError('Invalid call timeout')
 const entries = new Map()
 function key(scope) {
  if (typeof scope?.accountId !== 'string' || !scope.accountId || scope.accountId.length > 256 || /[\s\p{C}]/u.test(scope.accountId)) throw new Error('Invalid account')
  if (typeof scope.chatId !== 'string' || !/^\d{1,32}@(s\.whatsapp\.net|lid)$/.test(scope.chatId) || scope.actorId !== scope.chatId) throw new Error('Private self-request required')
  return JSON.stringify([scope.accountId, scope.chatId])
 }
 function find(scope) { try { return entries.get(key(scope)) } catch { return undefined } }
 function cancel(entry, error) {
  if (entry.state !== 'closing') {
   entry.state = 'closing'
   clearTimeout(entry.timer)
   entry.abort.abort(error)
   entry.reject(error)
  }
 }
 function waitActive(call, signal) {
  return new Promise((resolve, reject) => {
   function finish(error) {
    call.off('stateChange', check)
    signal.removeEventListener('abort', aborted)
    if (error) reject(error); else resolve()
   }
   function aborted() { finish(signal.reason) }
   function check() {
    if (signal.aborted) aborted()
    else if (call.status === 'active') finish()
    else if (call.status === 'ended') finish(new Error('Call ended before activation'))
   }
   call.on('stateChange', check)
   signal.addEventListener('abort', aborted, { once: true })
   check()
  })
 }
 function cleanup(entry) {
  if (entry.cleanup) return entry.cleanup
  entry.cleanup = (async () => {
   const errors = []
   if (entry.call) entry.call.off('ended', entry.ended)
   if (entry.playback) {
    try { await entry.playback.close(); entry.playback = null } catch (error) { errors.push(error) }
   }
   if (entry.call && entry.call.status !== 'ended') {
    try { await entry.call.hangup() } catch (error) { errors.push(error) }
   }
   if (entry.call && entry.call.status !== 'ended') errors.push(new Error('Call termination not confirmed'))
   if (errors.length) throw new AggregateError(errors, 'Call cleanup failed')
   sessions.release(entry.queue)
   if (entries.get(entry.id) === entry) entries.delete(entry.id)
  })().finally(() => { entry.cleanup = null })
  return entry.cleanup
 }
 async function run(entry) {
  try {
   const call = await place(entry.accountId, entry.target)
   entry.call = call
   entry.ended = () => {
    const wasActive = entry.state === 'active'
    cancel(entry, new Error('Call ended'))
    if (wasActive) void cleanup(entry).catch(() => {})
   }
   call.on('ended', entry.ended)
   entry.abort.signal.throwIfAborted()
   await waitActive(call, entry.abort.signal)
   entry.abort.signal.throwIfAborted()
   entry.playback = createPlayback({ call, queue: entry.queue })
   entry.abort.signal.throwIfAborted()
   if (call.status !== 'active') throw new Error('Call is no longer active')
   entry.state = 'active'
   clearTimeout(entry.timer)
   entry.resolve(entry.playback)
  } catch (error) {
   cancel(entry, error)
   await cleanup(entry)
  }
 }
 async function start(scope) {
  if (scope?.consent !== true) throw new Error('Consent required')
  const id = key(scope)
  const existing = entries.get(id)
  if (existing) {
   if (existing.state === 'closing') throw new Error('Call is closing')
   return existing.ready
  }
  const queue = sessions.open(scope)
  const entry = { id, accountId: scope.accountId, target: scope.chatId, queue, abort: new AbortController(), state: 'connecting' }
  entry.ready = new Promise((resolve, reject) => { entry.resolve = resolve; entry.reject = reject })
  entries.set(id, entry)
  entry.timer = setTimeout(() => cancel(entry, new Error('Call timed out')), timeoutMs)
  entry.task = run(entry)
  // The caller sees the readiness error; unresolved cleanup retains the reservation.
  void entry.task.catch(() => {})
  return entry.ready
 }
 async function closeEntry(entry) {
  if (!entry) return false
  cancel(entry, new Error('Call cancelled'))
  // Never release capacity while an uncancellable placement is still pending.
  await entry.task.catch(() => {})
  if (entries.get(entry.id) === entry) await cleanup(entry)
  return true
 }
 return Object.freeze({
  start,
  get(scope) { const entry = find(scope); return entry?.state === 'active' && entry.call.status === 'active' ? entry.playback : null },
  close: scope => closeEntry(find(scope)),
  closeAccount: accountId => Promise.allSettled([...entries.values()].filter(entry => entry.accountId === accountId).map(closeEntry)),
  closeAll: () => Promise.allSettled([...entries.values()].map(closeEntry))
 })
}

import { createMusicQueue } from './music-queue.js'

// In-memory reservations only. Callers must derive IDs from authenticated socket/chat context.
// A session handle is internal; never expose it or release/closeAccount through user input.
export function createMusicSessions({ maxSessions = 1, maxTracks = 100 } = {}) {
 if (!Number.isInteger(maxSessions) || maxSessions < 1 || maxSessions > 100) throw new RangeError('Invalid session limit')
 if (!Number.isInteger(maxTracks) || maxTracks < 1 || maxTracks > 1000) throw new RangeError('Invalid queue limit')
 const sessions = new Map()
 const handles = new WeakMap()
 function validateId(value, field) {
  if (typeof value !== 'string' || !value.length || value.length > 256 || /[\s\p{C}]/u.test(value)) throw new Error('Invalid ' + field)
  return value
 }
 function key({ accountId, chatId }) {
  return JSON.stringify([validateId(accountId, 'accountId'), validateId(chatId, 'chatId')])
 }
 function get(scope) {
  const id = key(scope)
  const actorId = validateId(scope.actorId, 'actorId')
  const entry = sessions.get(id)
  return entry?.ownerId === actorId ? entry.handle : null
 }
 function release(handle) {
  const entry = handles.get(handle)
  if (!entry || sessions.get(entry.id) !== entry) return false
  entry.active = false
  entry.queue.stop()
  sessions.delete(entry.id)
  handles.delete(handle)
  return true
 }
 function open(scope) {
  if (scope?.consent !== true) throw new Error('Consent required')
  const id = key(scope)
  const actorId = validateId(scope.actorId, 'actorId')
  const existing = sessions.get(id)
  if (existing) {
   if (existing.ownerId !== actorId) throw new Error('Session occupied')
   return existing.handle
  }
  if (sessions.size >= maxSessions) throw new RangeError('Session limit reached')
  const queue = createMusicQueue({ maxTracks })
  const entry = { id, accountId: scope.accountId, ownerId: actorId, queue, active: true, handle: null }
  const guard = fn => (...args) => {
   if (!entry.active) throw new Error('Session closed')
   return fn(...args)
  }
  const handle = Object.freeze({
   add: guard(queue.add), start: guard(queue.start), skip: guard(queue.skip), stop: guard(queue.stop),
   setRepeat: guard(queue.setRepeat), snapshot: guard(queue.snapshot),
   finish: token => entry.active ? queue.finish(token) : null,
   fail: token => entry.active ? queue.fail(token) : null
  })
  entry.handle = handle
  sessions.set(id, entry)
  handles.set(handle, entry)
  return handle
 }
 function closeMatching(predicate) {
  let count = 0
  for (const entry of sessions.values()) if (predicate(entry) && release(entry.handle)) count++
  return count
 }
 return Object.freeze({
  open, get, release,
  close: scope => { const handle = get(scope); return handle ? release(handle) : false },
  closeAccount(accountId) {
   const id = validateId(accountId, 'accountId')
   return closeMatching(entry => entry.accountId === id)
  },
  closeAll: () => closeMatching(() => true),
  size: () => sessions.size
 })
}

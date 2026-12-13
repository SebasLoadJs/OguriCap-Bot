import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
function installedVersion(name) {
 let directory
 try { directory = dirname(require.resolve(name)) } catch { return undefined }
 for (;;) {
  try {
   const manifest = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'))
   if (manifest.name === name) return manifest.version
  } catch (error) { if (error.code !== 'ENOENT') throw error }
  const parent = dirname(directory)
  if (parent === directory) return undefined
  directory = parent
 }
}
function stableVersion(value) {
 return typeof value === 'string' && /^\d+\.\d+\.\d+$/.test(value) ? value.split('.').map(Number) : null
}

// This checks the inspected package contract, not live protocol compatibility.
export async function loadMusicVoip({ enabled = false, readVersion = installedVersion, importer = () => import('baileys-voip') } = {}) {
 if (enabled !== true) return null
 const baileys = stableVersion(readVersion('baileys'))
 const relay = stableVersion(readVersion('node-datachannel'))
 if (!baileys || baileys[0] !== 7 || baileys[1] < 2 || readVersion('baileys-voip') !== '0.1.1' || !relay || (relay[0] === 0 && (relay[1] < 33 || (relay[1] === 33 && relay[2] < 6)))) throw new Error('Incompatible Oguri Live dependencies')
 const api = await importer()
 if (!api || ['createCallManager', 'createAudioPlayer', 'createAudioResource'].some(name => typeof api[name] !== 'function')) throw new Error('Missing VoIP exports')
 return api
}

// Internal registry. Attach only authenticated sockets using trusted account IDs.
// Detach is separate from session cleanup: the integrator must close both.
export function createVoipSocketRegistry({ createCallManager }) {
 if (typeof createCallManager !== 'function') throw new TypeError('Invalid call manager factory')
 const entries = new Map(), sockets = new WeakMap()
 function attach(id, socket) {
  if (typeof id !== 'string' || !id || id.length > 256 || /[\s\p{C}]/u.test(id) || !socket || typeof socket !== 'object') throw new Error('Invalid socket registration')
  const previous = entries.get(id)
  if (previous?.socket === socket && !previous.closing) return
  if (previous || sockets.has(socket)) throw new Error('Socket or account already registered')
  entries.set(id, { socket, manager: null, closing: false, pending: new Set(), late: new Set(), cleanup: null })
  sockets.set(socket, id)
 }
 async function place(id, target) {
  if (typeof target !== 'string' || !/^\d{1,32}@(s\.whatsapp\.net|lid)$/.test(target)) throw new Error('Invalid private target')
  const entry = entries.get(id)
  if (!entry || entry.closing) throw new Error('VoIP socket closed or unavailable')
  entry.manager ??= createCallManager(entry.socket)
  const task = (async () => {
   const call = await entry.manager.place(target, { video: false })
   if (entry.closing) {
    entry.late.add(call)
    throw new Error('VoIP socket closed during placement')
   }
   return call
  })()
  entry.pending.add(task)
  try { return await task } finally { entry.pending.delete(task) }
 }
 async function detach(id, socket) {
  const entry = entries.get(id)
  if (!entry || entry.socket !== socket) return false
  entry.closing = true
  if (!entry.cleanup) entry.cleanup = (async () => {
   await entry.manager?.destroy()
   await Promise.allSettled([...entry.pending])
   for (const call of entry.late) {
    if (call.status !== 'ended') await call.hangup()
    if (call.status !== 'ended') throw new Error('Late call termination not confirmed')
    entry.late.delete(call)
   }
   entries.delete(id)
   sockets.delete(socket)
   return true
  })().finally(() => { entry.cleanup = null })
  return entry.cleanup
 }
 return Object.freeze({ attach, place, detach })
}

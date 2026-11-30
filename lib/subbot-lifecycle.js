import { realpathSync } from 'node:fs'
import { resolve } from 'node:path'

// A start failure is not authorization to erase a session or its panel record.
export function markSubbotStartFailed(record, reason) {
  if (!record || record.connected === true || record.isOnline === true) return false
  const known = ['authentication_timeout', 'timeout', 'startup_failed']
  Object.assign(record, { estado: 'inactivo', connected: false, isOnline: false,
    qr_data: null, pairingCode: null, last_disconnect_reason: known.includes(reason) ? reason : 'startup_failed' })
  return true
}

// A WebSocket can be open while WhatsApp is still waiting for authentication.
// Registered credentials are retained even when the transport is temporarily offline.
export function shouldExpireSubbotAuth(socket, { registered = false } = {}) {
  if (!socket || registered === true || socket.authState?.creds?.registered === true) return false
  return socket.oguriConnectionState !== 'open'
}

export function isCurrentSubbotOpen(source, current, terminal = false) {
  return !terminal && source === current && source?.oguriConnectionState === 'open'
}

// Late QR or pairing updates must never overwrite a connected or deleted subbot record.
export function shouldAcceptSubbotAuthUpdate(record, patch, { active = true } = {}) {
  if (!active || !record || !patch || typeof patch !== 'object') return false
  const hasAuthSecret = Boolean(patch.qr_data || patch.pairingCode)
  if (!hasAuthSecret) return true
  if (record.connected === true || record.isOnline === true) return false
  if (String(record.estado || '').toLowerCase() === 'activo') return false
  return true
}

// Shared across hot-reloaded plugin instances; this is a process-local lease.
export function createSessionLeases(canonicalize = value => {
  try { return realpathSync(value) } catch { return resolve(value) }
}) {
  const leases = new Map()
  return {
    has(path) { return leases.has(canonicalize(path)) },
    acquire(path) {
      const key = canonicalize(path)
      if (leases.has(key)) return null
      const token = Symbol(key)
      leases.set(key, token)
      return () => {
        if (leases.get(key) !== token) return false
        leases.delete(key)
        return true
      }
    }
  }
}
export const subbotSessionLeases = createSessionLeases()

/**
 * Tracks active and pending subbot disposers so graceful shutdown drains
 * credentials and closes WebSockets without calling logout().
 */
export function createSubbotShutdownRegistry() {
  const disposers = new Set()
  return {
    register(dispose) {
      if (typeof dispose !== 'function') return () => {}
      disposers.add(dispose)
      return () => { disposers.delete(dispose) }
    },
    size() {
      return disposers.size
    },
    async disposeAll() {
      const snapshot = [...disposers]
      disposers.clear()
      await Promise.allSettled(snapshot.map((dispose) => Promise.resolve().then(() => dispose())))
    },
  }
}

export const subbotShutdownRegistry = createSubbotShutdownRegistry()

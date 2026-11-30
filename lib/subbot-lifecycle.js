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

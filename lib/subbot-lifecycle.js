// A start failure is not authorization to erase a session or its panel record.
export function markSubbotStartFailed(record, reason) {
  if (!record || record.connected === true || record.isOnline === true) return false
  const known = ['authentication_timeout', 'timeout', 'startup_failed']
  Object.assign(record, { estado: 'inactivo', connected: false, isOnline: false,
    qr_data: null, pairingCode: null, last_disconnect_reason: known.includes(reason) ? reason : 'startup_failed' })
  return true
}

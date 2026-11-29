import { getJwtAuth } from './middleware/core.js'
const admins = new Set(['owner','admin','administrador'])
const norm = value => String(value || '').trim()
export const isSocketAdmin = user => admins.has(norm(user?.rol).toLowerCase())
export const ownsSubbot = (user, record) => Boolean(user?.username && record && norm(record.usuario || record.owner) === user.username)
export function canReceiveSubbot(user, record) { return isSocketAdmin(user) || ownsSubbot(user,record) }
export async function authenticateSocket(token) {
  if (typeof token !== 'string' || !token || token.length > 8192) return null
  const auth = await getJwtAuth({headers:{authorization:'Bearer '+token}})
  if (!auth.ok || !Number.isFinite(auth.decoded?.exp) || auth.decoded.exp*1000 <= Date.now()) return null
  return {username:auth.user.username,rol:auth.user.rol,exp:auth.decoded.exp}
}
export function canReceiveNotification(user, notification) {
  if (!user?.username) return false
  const target = notification?.usuario || notification?.para || notification?.for
  if (target && target !== 'all' && target !== 'todos' && target !== user.username) return false
  const roles=notification?.targetRoles
  if (roles && !(Array.isArray(roles)?roles:[roles]).some(r=>norm(r).toLowerCase()===norm(user.rol).toLowerCase())) return false
  return true
}
export function publicBotStatus(status) {
  return {...status,phone:null,qrCode:null,pairingCode:null,pairingPhone:null}
}

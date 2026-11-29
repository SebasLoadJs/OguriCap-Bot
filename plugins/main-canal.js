import { sendCard } from '../lib/oguri-ui.js'
const handler = async (m, { conn }) => {
  const channelUrl = String(global.channel || '').trim()
  let valid = false
  try {
    const url = new URL(channelUrl)
    valid = url.protocol === 'https:' && ['whatsapp.com', 'www.whatsapp.com'].includes(url.hostname) && /^\/channel\/[A-Za-z0-9_-]+\/?$/.test(url.pathname) && !url.username && !url.password
  } catch {}
  return sendCard(conn, m, valid ? {
    title: 'NUESTRA COMUNIDAD',
    body: 'Descubre novedades, actualizaciones y avisos de OguriCap.',
    lines: [channelUrl], footer: 'OguriCap · Canal oficial'
  } : { title: 'CANAL OFICIAL', body: 'El canal oficial todavía no está configurado.' })
}
handler.help = ['canal']
handler.tags = ['info']
handler.command = ['canal', 'channel']
export default handler

import { parsePoll, parseEvent, communityEnabled } from '../lib/community-events.js'
import { sendCard, safeReact } from '../lib/oguri-ui.js'

const handler = async (m, { conn, text = '', command, usedPrefix = '#', isAdmin = false, isOwner = false }) => {
  if (!m.isGroup || !(isAdmin || isOwner)) return sendCard(conn, m, {
    title: 'ACCESO RESTRINGIDO', body: 'Solo los administradores del grupo pueden crear encuestas y eventos.' })
  if (!communityEnabled(conn)) return sendCard(conn, m, {
    title: 'COMUNIDAD', body: 'Esta función está desactivada para este bot.' })
  const poll = ['encuesta','poll'].includes(command)
  let payload
  try {
    payload = poll ? parsePoll(text) : parseEvent(text)
  } catch {
    return sendCard(conn, m, poll ? {
      title: 'CREAR ENCUESTA', body: 'Escribe una pregunta y entre 2 y 12 opciones diferentes, separadas por |.',
      lines: [`✧ ${usedPrefix}encuesta ¿Qué jugamos? | Anime | Música | Trivia`],
      footer: 'Una respuesta por participante.'
    } : {
      title: 'CREAR EVENTO', body: 'Escribe el nombre, fecha futura con zona horaria y una descripción opcional.',
      lines: [`✧ ${usedPrefix}evento Noche de anime | 2027-01-15T20:00-03:00 | Maratón en comunidad`],
      footer: 'Cambia la fecha y la zona horaria según tu evento.'
    })
  }
  try {
    await conn.sendMessage(m.chat, payload, { quoted: m })
  } catch {
    return sendCard(conn, m, { title: 'COMUNIDAD', body: 'No se pudo enviar el formato nativo. No se creó una encuesta o evento de texto.',
      footer: 'Inténtalo de nuevo más tarde.' })
  }
  await safeReact(m, '✅')
}
handler.help = ['encuesta <pregunta | opciones>', 'evento <nombre | fecha | descripción>']
handler.tags = ['grupo']
handler.command = ['encuesta','poll','evento','event']
handler.group = true
handler.admin = true
export default handler

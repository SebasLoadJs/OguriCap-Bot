import { buildPublicCommandCatalog, searchCommands } from '../lib/command-catalog.js'
import { renderCard } from '../lib/oguri-ui.js'
import { buildQuickReplies, interactiveEnabled, sendInteractiveList } from '../lib/oguri-interactive.js'

const handler = async (m, { conn, usedPrefix, text }) => {
  const prefix = usedPrefix || '#'
  const query = String(text || '').trim().slice(0, 80)
  if (!query) return conn.reply(m.chat,
    `୨୧ *EXPLORADOR DE COMANDOS*\n\nEscribe un nombre o categoría.\n\n✧ ${prefix}buscarcomando sticker\n✧ ${prefix}buscarcomando anime\n\n> Volver al menú: ${prefix}menu`, m)

  const data = global.db?.data
  const catalog = buildPublicCommandCatalog(global.plugins, {
    ...data?.panel?.disabledPlugins, ...data?.disabledPlugins
  })
  const matches = searchCommands(catalog, query)
  if (!matches.length) return conn.reply(m.chat,
    `✧ No encontré comandos disponibles. Prueba otro término o abre *${prefix}menu*.`, m)

  const lines = matches.map(item => {
    const restrictions = [item.group && 'Grupo', item.admin && 'Admin',
      item.botAdmin && 'Bot admin', item.premium && 'Premium'].filter(Boolean)
    return `✧ *${prefix}${item.name}*${restrictions.length ? ' · ' + restrictions.join(' / ') : ''}`
  })
  const textCard = renderCard({ title: 'EXPLORADOR DE COMANDOS', lines, footer: `Más categorías: ${prefix}menu` })
  const buttons = buildQuickReplies([{ title: 'Volver al menú', id: `${prefix}menu` }])
  return sendInteractiveList(conn, m, { text: textCard, buttons, enabled: interactiveEnabled(conn, data) })
}

handler.help = ['buscarcomando <término>']
handler.tags = ['tools']
handler.command = ['buscarcomando']
export default handler

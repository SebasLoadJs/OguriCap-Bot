import { transferBank,economyError } from '../lib/economy-engine.js'
import { renderCard } from '../lib/oguri-ui.js'
async function handler(m,{conn,args=[],usedPrefix='#'}) {
  const data=global.db?.data
  if (!m.isGroup || !data?.chats?.[m.chat]?.economy) return m.reply(`ꕥ Economía desactivada. Un administrador puede activarla con ${usedPrefix}economy on.`)
  if (!args[0]) return m.reply(`✧ ${usedPrefix}pay 25000 @usuario`)
  const mentions=await m.mentionedJid
  const who=m.quoted?.sender || mentions?.[0] || (/^\+?\d{7,15}$/.test(args[1] || '') ? args[1].replace(/^\+/,'')+'@s.whatsapp.net' : '')
  const result=transferBank(data.users,m.sender,who,args[0])
  if (!result.ok) return m.reply(economyError(result.reason))
  return conn.reply(m.chat,renderCard({title:'TRANSFERENCIA COMPLETADA',body:`¥${result.amount.toLocaleString()} ${global.currency || 'monedas'}`,lines:[`✧ Destinatario · @${who.split('@')[0]}`,`✧ Saldo bancario · ¥${result.balance.toLocaleString()}`],footer:'OguriCap · Banco'}),m,{mentions:[who]})
}
handler.help=['pay']
handler.tags=['rpg']
handler.command=['pay','coinsgive','givecoins']
handler.group=true
export default handler

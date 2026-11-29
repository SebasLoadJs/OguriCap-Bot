import { moveBalance, economyError } from '../lib/economy-engine.js'
import { sendCard } from '../lib/oguri-ui.js'
const handler = async (m, { conn, args = [], usedPrefix = '#' }) => {
  const data=global.db?.data
  if (!m.isGroup || !data?.chats?.[m.chat]?.economy) return m.reply(`ꕥ Economía desactivada. Un administrador puede activarla con ${usedPrefix}economy on.`)
  const user=data.users?.[m.sender]
  if (!args[0]) return sendCard(conn,m,{title:'BANCO OGURICAP',body:'Ingresa la cantidad que deseas depositar.',lines:[`✧ ${usedPrefix}depositar 25000`,`✧ ${usedPrefix}depositar all`]})
  const result=moveBalance(user,'coin','bank',args[0])
  if (!result.ok) return m.reply(economyError(result.reason))
  return sendCard(conn,m,{title:'DEPÓSITO COMPLETADO',body:`¥${result.amount.toLocaleString()} ${global.currency || 'monedas'}`,lines:[`✧ Cartera · ¥${user.coin.toLocaleString()}`,`✧ Banco · ¥${user.bank.toLocaleString()}`],footer:'OguriCap · Banco'})
}
handler.help=['depositar']
handler.tags=['rpg']
handler.command=["deposit","depositar","d","dep"]
handler.group=true
export default handler

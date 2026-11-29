import { claimPeriodicReward,economyError } from '../lib/economy-engine.js'
import { sendCard } from '../lib/oguri-ui.js'
const handler=async(m,{conn,usedPrefix='#'})=>{
 const data=global.db?.data
 if (!m.isGroup || !data?.chats?.[m.chat]?.economy) return m.reply(`ꕥ Economía desactivada. Actívala con ${usedPrefix}economy on.`)
 const result=claimPeriodicReward(data.users?.[m.sender],'monthly')
 if (!result.ok) {
  if (result.reason==='cooldown') {
   const seconds=Math.ceil(result.remaining/1000)
   return m.reply(`ꕥ Ya reclamaste tu recompensa mensual. Vuelve en ${Math.floor(seconds/86400)}d ${Math.floor(seconds%86400/3600)}h ${Math.floor(seconds%3600/60)}m ${seconds%60}s.`)
  }
  return m.reply(economyError(result.reason))
 }
 return sendCard(conn,m,{title:'RECOMPENSA MENSUAL',body:`¥${result.amount.toLocaleString()} ${global.currency || 'monedas'}`,lines:[`✧ Experiencia · +${result.experience}`,`✧ Racha · ${result.streak}`,`✧ Próxima recompensa · ¥${result.next.toLocaleString()}`,result.lost?'✧ Tu racha anterior terminó.':''],footer:'OguriCap · RPG'})
}
handler.help=["monthly","mensual"]
handler.tags=['rpg']
handler.command=["monthly","mensual"]
handler.group=true
export default handler

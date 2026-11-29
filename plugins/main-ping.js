import {performance} from 'node:perf_hooks'
import {renderCard} from '../lib/oguri-ui.js'
function uptime(seconds){
 const total=Math.max(0,Math.floor(seconds)),days=Math.floor(total/86400),hours=Math.floor(total/3600)%24,minutes=Math.floor(total/60)%60
 return [days&&days+' d',hours&&hours+' h',minutes&&minutes+' min'].filter(Boolean).join(' ')||'Menos de un minuto'
}
const handler=async(m,{conn})=>{
 const start=performance.now()
 const sent=await conn.reply(m.chat,'✦ Comprobando mi conexión...',m)
 const elapsed=Math.max(0,Math.round(performance.now()-start))
 const text=renderCard({kind:'success',title:'¡Pong!',body:'Estoy aquí ♡',lines:['✧ Envío de respuesta: '+elapsed+' ms','✧ Tiempo activo: '+uptime(process.uptime())]})
 if(sent?.key){
  try{await conn.sendMessage(m.chat,{text,edit:sent.key});return}catch{}
 }
 await conn.reply(m.chat,text,m)
}
handler.help=['ping']
handler.tags=['info']
handler.command=['ping','p']
export default handler

import {buyPremium,premiumStatus,PREMIUM_TERMS,premiumError} from '../lib/premium-engine.js'
import {sendCard,safeReact} from '../lib/oguri-ui.js'
const handler=async(m,{conn,usedPrefix='#',command,args=[],isROwner=false})=>{
 const user=global.db?.data?.users?.[m.sender]
 const context={sender:m.sender,allowlist:global.prems,owner:isROwner}
 const status=premiumStatus(user,context)
 const currency=global.currency||'monedas'
 if(!args.length)return sendCard(conn,m,{title:'OGURICAP · PREMIUM',body:status.active?(status.expiresAt?'Premium activo hasta '+new Date(status.expiresAt).toISOString():'Premium permanente'):'Plan gratuito',lines:[...Object.entries(PREMIUM_TERMS).map(([key,p])=>'✧ '+p.label+' ('+key+'): '+(p.price+p.fee).toLocaleString('es')+' '+currency+' (comisión incluida)'),usedPrefix+command+' 1 d'],footer:'Compra con monedas virtuales. No se cobra dinero real.'})
 if(args.length>2)return sendCard(conn,m,{title:'PREMIUM',body:premiumError('invalid')})
 const result=buyPremium(user,args[0],args[1]||'h',context)
 if(!result.ok)return sendCard(conn,m,{title:'PREMIUM',body:premiumError(result.reason)})
 await sendCard(conn,m,{title:'PREMIUM ACTIVADO',body:result.count+' '+result.label+' de acceso',lines:['✧ Total: '+result.total+' '+currency,'✧ Comisión incluida: '+result.fee,'✧ Efectivo: '+result.coin,'✧ Banco: '+result.bank,'✧ Vence: '+new Date(result.expiresAt).toISOString()],footer:'OguriCap · Compra completada'})
 await safeReact(m,'✅')
}
handler.tags=['rg']
handler.help=['premium']
handler.command=['vip','premium','prem']
export default handler

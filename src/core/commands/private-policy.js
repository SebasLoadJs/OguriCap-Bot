// Exact command names only: arguments never grant access.
const privateCommands=new Set('code p ping qr estado status infobot botinfo report reportar invite join logout suggest help menu panel reg registro register miregistro panelinfo buscarcomando canal channel guardasticker misstickers enviarsticker borrarsticker crearcoleccion colecciones buscarsticker renombrarsticker moversticker renombrarcoleccion borrarcoleccion exportarcoleccion importarcoleccion publicarpack catalogostickers mispaquetes descargarpack importarpack retirarpack premium vip prem'.split(' '))
export const permitsPrivateCommand=command=>typeof command==='string'&&privateCommands.has(command.toLowerCase())
export function isAllowedPrivateSender(settings,sender,equals){
 const list=Array.isArray(settings?.antiPrivateAllowlist)?settings.antiPrivateAllowlist:[]
 return list.some(jid=>typeof jid==='string'&&jid&&equals(jid,sender))
}
export function shouldRestrictPrivate({settings,group,fromMe,owner,baileys,sender,equals}){
 return Boolean(settings?.antiPrivate&&!group&&!fromMe&&!owner&&!baileys&&!isAllowedPrivateSender(settings,sender,equals))
}

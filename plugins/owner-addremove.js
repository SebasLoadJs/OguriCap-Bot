import {updatePremium,premiumError,listPremiumUsers,normalizePremiumJid} from '../lib/premium-engine.js'

const handler = async (m, { conn, text, args, command, isROwner }) => {
if (!isROwner) return
try {
const now = Date.now()
const user = global.db.data.users
let mentionedJid = await m.mentionedJid
let who = mentionedJid && mentionedJid.length ? mentionedJid[0] : m.quoted && await m.quoted.sender ? await m.quoted.sender : null
switch (command) {
case 'addcoin': {
if (!who) return m.reply('❀ Por favor, menciona al usuario o cita un mensaje.')
const coinTxt = text.replace(/^@\S+\s*/, '').trim().split(' ')[0]
if (!coinTxt) return m.reply(`ꕥ Por favor, ingresa la cantidad que deseas añadir.`)
if (isNaN(coinTxt)) return m.reply(`ꕥ Solo se permiten números.`)
await m.react('🕒')
const dmt = parseInt(coinTxt)
const impts = 0
const pjkC = Math.ceil(dmt * impts)
if (dmt + pjkC < 1) return m.react('✖️'), m.reply(`ꕥ Mínimo es *1*`)
user[who].coin += dmt
await m.react('✔️')
m.reply(`❀ *Añadido:*\n» ${dmt} \n@${who.split('@')[0]}, recibiste ${dmt} ${currency}`, null, { mentions: [who] })
break
}
case 'addxp': {
if (!who) return m.reply('❀ Por favor, menciona al usuario o cita un mensaje.')
const xpTxt = text.replace(/^@\S+\s*/, '').trim().split(' ')[0]
if (!xpTxt) return m.reply(`ꕥ Ingresa la cantidad de experiencia (XP) que deseas añadir.`)
if (isNaN(xpTxt)) return m.reply(`ꕥ Solo números son permitidos.`)
await m.react('🕒')
const xp = parseInt(xpTxt)
const pajak = 0
const pjkX = Math.ceil(xp * pajak)
if (xp + pjkX < 1) return m.react('✖️'), m.reply(`ꕥ El mínimo de experiencia (XP) es *1*`)
user[who].exp += xp
await m.react('✔️')
m.reply(`❀ XP Añadido: *${xp}* \n@${who.split('@')[0]}, recibiste ${xp} XP`, null, { mentions: [who] })
break
}
case 'addprem': {
const jid=normalizePremiumJid(who)
if(!jid)return m.reply('❀ Menciona al usuario o responde a su mensaje.')
const parts=String(text||'').trim().replace(/^@\S+\s*/, '').split(/\s+/)
if(parts.length!==2)return m.reply('ꕥ Ejemplo: addprem 1 d')
const target=user[jid]||{}
const result=updatePremium(target,{mode:'extend',amount:parts[0],unit:parts[1],now})
if(!result.ok)return m.reply(premiumError(result.reason))
if(!user[jid])user[jid]=target
await conn.reply(m.chat,'✧ Premium añadido para @'+jid.split('@')[0]+'\nVence: '+new Date(result.expiresAt).toISOString(),m,{mentions:[jid]})
break
}
case 'delprem': {
const jid=normalizePremiumJid(who)
if(!jid||!user[jid])return m.reply('ꕥ Usuario no encontrado.')
updatePremium(user[jid],{mode:'revoke',now})
const permanent=listPremiumUsers({},global.prems,now).some(entry=>entry.jid===jid)
await conn.reply(m.chat,permanent?'✧ Membresía local revocada. El acceso de configuración sigue activo.':'✧ Membresía local revocada para @'+jid.split('@')[0],m,{mentions:[jid]})
break
}
case 'listprem': {
const members=listPremiumUsers(user,global.prems,now)
const count=/^\d+$/.test(String(args?.[0]||''))?Math.min(50,Math.max(1,Number(args[0]))):10
const selected=members.slice(0,count)
await conn.reply(m.chat,['୨୧ *PREMIUM ACTIVO*','Total: '+members.length,...selected.map(entry=>'✧ @'+entry.jid.split('@')[0]+' · '+(entry.expiresAt?new Date(entry.expiresAt).toISOString():'Permanente'))].join('\n'),m,{mentions:selected.map(x=>x.jid)})
break
}}} catch (error) {
m.reply(`⚠︎ Se ha producido un problema.\n> Usa ${command} report para informarlo.\n\n${error.message}`)
}}

handler.help = ['addcoin', 'addxp', 'addprem', 'delprem', 'listprem']
handler.tags = ['owner']
handler.rowner = true
handler.command = ['addcoin', 'addxp', 'addprem', 'delprem', 'listprem']

export default handler


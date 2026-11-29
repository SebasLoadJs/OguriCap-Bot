import {safeBalance} from './economy-engine.js'
export const PREMIUM_TERMS=Object.freeze({
 h:Object.freeze({duration:3600000,price:1000,fee:20,label:'hora(s)'}),
 d:Object.freeze({duration:86400000,price:10000,fee:200,label:'día(s)'}),
 s:Object.freeze({duration:604800000,price:25000,fee:500,label:'semana(s)'}),
 m:Object.freeze({duration:2592000000,price:50000,fee:1000,label:'mes(es)'})
})
const MAX_DURATION=366*86400000
const normalizeJid=value=>{
 const text=String(value||'').trim()
 if(/^\+?[\d ()-]+$/.test(text))return text.replace(/\D/g,'')+'@s.whatsapp.net'
 const m=text.match(/^(\d+)(?::\d+)?@(s\.whatsapp\.net|lid)$/)
 return m?m[1]+'@'+m[2]:null
}
export function premiumStatus(user,{sender,allowlist=[],owner=false,now=Date.now()}={}){
 const jid=normalizeJid(sender)
 if(owner===true)return {active:true,source:'owner',expiresAt:null}
 if(jid&&Array.isArray(allowlist)&&allowlist.some(v=>normalizeJid(v)===jid))return {active:true,source:'allowlist',expiresAt:null}
 if(user?.premium!==true)return {active:false,source:'free',expiresAt:null}
 const expires=user.premiumTime
 if(expires==null||expires===0)return {active:true,source:'legacy_permanent',expiresAt:null}
 if(Number.isSafeInteger(expires)&&expires>now)return {active:true,source:'timed',expiresAt:expires}
 return {active:false,source:'expired',expiresAt:null}
}
export function premiumQuote(amount,unit='h'){
 const key=String(unit).toLowerCase()
 const term=Object.hasOwn(PREMIUM_TERMS,key)?PREMIUM_TERMS[key]:null
 const raw=String(amount??'').trim(),count=/^\d+$/.test(raw)?Number(raw):NaN
 if(!term||!Number.isSafeInteger(count)||count<1||count>Math.floor(MAX_DURATION/term.duration))return null
 return {count,unit:key,label:term.label,duration:count*term.duration,price:count*term.price,fee:count*term.fee,total:count*(term.price+term.fee)}
}
export function buyPremium(user,amount,unit,context={}){
 const now=context.now??Date.now(),quote=premiumQuote(amount,unit)
 if(!user||!quote||!Number.isSafeInteger(now)||now<0)return {ok:false,reason:'invalid'}
 const status=premiumStatus(user,{...context,now})
 if(status.active&&status.expiresAt===null)return {ok:false,reason:'permanent'}
 const coin=safeBalance(user.coin),bank=safeBalance(user.bank)
 if(coin===null||bank===null||!Number.isSafeInteger(coin+bank))return {ok:false,reason:'invalid_balance'}
 if(coin+bank<quote.total)return {ok:false,reason:'insufficient'}
 const expiresAt=Math.max(now,status.expiresAt||0)+quote.duration
 if(!Number.isSafeInteger(expiresAt)||expiresAt-now>MAX_DURATION)return {ok:false,reason:'duration_limit'}
 const debit=Math.min(coin,quote.total)
 user.coin=coin-debit
 user.bank=bank-(quote.total-debit)
 user.premium=true
 user.premiumTime=expiresAt
 return {ok:true,expiresAt,...quote,coin:user.coin,bank:user.bank}
}
export const premiumError=reason=>({
 invalid:'Indica una cantidad entera positiva y una unidad válida: h, d, s, m.',
 permanent:'Ya tienes Premium permanente. No necesitas comprar tiempo.',
 duration_limit:'El tiempo acumulado no puede superar 366 días.',
 insufficient:'No tienes suficientes monedas virtuales.',
 invalid_balance:'No se pudo validar tu saldo. Contacta con soporte.'
}[reason]||'No se pudo completar la operación.')

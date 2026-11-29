// All monetary changes are synchronous and validated before mutation.
export function safeBalance(value) {
  return value == null ? 0 : Number.isSafeInteger(value) && value >= 0 ? value : null
}
export function parseAmount(value, available, { minimum = 1, allowAll = false } = {}) {
  const text = String(value ?? '').trim().toLowerCase()
  const amount = allowAll && text === 'all' ? available : /^\d+$/.test(text) ? Number(text) : NaN
  return Number.isSafeInteger(amount) && amount >= minimum ? amount : null
}
export function moveBalance(user, from, to, input) {
  if (!user || !['coin','bank'].includes(from) || !['coin','bank'].includes(to) || from === to) return {ok:false,reason:'invalid'}
  const source = safeBalance(user[from]), target = safeBalance(user[to])
  if (source === null || target === null) return {ok:false,reason:'invalid_balance'}
  const amount = parseAmount(input,source,{allowAll:true})
  if (amount === null) return {ok:false,reason:'invalid'}
  if (amount > source) return {ok:false,reason:'insufficient'}
  if (!Number.isSafeInteger(target+amount)) return {ok:false,reason:'invalid_balance'}
  user[from] = source-amount
  user[to] = target+amount
  return {ok:true,amount}
}
export function transferBank(users, from, to, input) {
  if (!from || !to || from === to || !Object.hasOwn(users || {},from) || !Object.hasOwn(users || {},to)) return {ok:false,reason:'recipient'}
  const source=users[from],target=users[to]
  const a=safeBalance(source?.bank),b=safeBalance(target?.bank)
  if (!source || !target || a===null || b===null) return {ok:false,reason:'invalid_balance'}
  const amount=parseAmount(input,a,{minimum:10})
  if (amount===null) return {ok:false,reason:'invalid'}
  if (amount>a) return {ok:false,reason:'insufficient'}
  if (!Number.isSafeInteger(b+amount)) return {ok:false,reason:'invalid_balance'}
  source.bank=a-amount
  target.bank=b+amount
  return {ok:true,amount,balance:source.bank}
}
export function awardWork(user,amount,now=Date.now()) {
  const coin=safeBalance(user?.coin)
  if (!user || coin===null || !Number.isSafeInteger(amount) || amount<2000 || amount>3500 || !Number.isSafeInteger(coin+amount)) return {ok:false,reason:'invalid_balance'}
  if (Number(user.lastwork)>now) return {ok:false,reason:'cooldown',remaining:user.lastwork-now}
  user.coin=coin+amount
  user.lastwork=now+120000
  return {ok:true,amount}
}
export const economyError = reason => ({
  invalid:'Ingresa una cantidad entera válida.',
  insufficient:'No tienes suficientes monedas para esta operación.',
  invalid_balance:'No se pudo validar el saldo. Contacta con soporte.',
  recipient:'Selecciona otro usuario registrado.'
}[reason] || 'No se pudo completar la operación.')

const rewardRules = Object.freeze({
 daily: {gap:86400000,max:200,base:20000,cap:1015000,expMin:20,expMax:100,streak:'streak',last:'lastDaily',global:'lastDailyGlobal'},
 weekly: {gap:604800000,max:30,base:40000,cap:185000,expMin:50,expMax:200,streak:'weeklyStreak',last:'lastweekly',global:'lastWeeklyGlobal'},
 monthly: {gap:2592000000,max:8,base:60000,cap:95000,expMin:100,expMax:500,streak:'monthlyStreak',last:'lastmonthly',global:'lastMonthlyGlobal'}
})
export function claimPeriodicReward(user,kind,now=Date.now(),random=Math.random) {
 const rule=rewardRules[kind]
 if (!user || !rule || !Number.isSafeInteger(now) || now<0) return {ok:false,reason:'invalid'}
 const coin=safeBalance(user.coin), exp=safeBalance(user.exp)
 const last=safeBalance(user[rule.last]), previous=safeBalance(user[rule.global]), oldStreak=safeBalance(user[rule.streak])
 if ([coin,exp,last,previous,oldStreak].includes(null)) return {ok:false,reason:'invalid_balance'}
 const nextEligible=Math.max(last,previous ? previous+rule.gap : 0)
 if (now<nextEligible) return {ok:false,reason:'cooldown',remaining:nextEligible-now}
 const lost=oldStreak>=1 && previous>0 && now-previous>rule.gap*1.5
 const streak=Math.min((lost?0:oldStreak)+1,rule.max)
 const amount=Math.min(rule.base+(streak-1)*5000,rule.cap)
 const draw=random()
 if (!Number.isFinite(draw) || draw<0 || draw>=1) return {ok:false,reason:'invalid'}
 const experience=Math.floor(draw*(rule.expMax-rule.expMin+1))+rule.expMin
 if (!Number.isSafeInteger(coin+amount) || !Number.isSafeInteger(exp+experience) || !Number.isSafeInteger(now+rule.gap)) return {ok:false,reason:'invalid_balance'}
 user.coin=coin+amount
 user.exp=exp+experience
 user[rule.streak]=streak
 user[rule.last]=now+rule.gap
 user[rule.global]=now
 return {ok:true,amount,experience,streak,lost,next:Math.min(rule.base+Math.min(streak,rule.max-1)*5000,rule.cap)}
}

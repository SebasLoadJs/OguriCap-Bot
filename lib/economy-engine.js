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

// In-memory operations: validate the entire change before mutating any state.
const ids = user => Array.isArray(user?.characters) ? user.characters : []
const owns = (user,id) => ids(user).some(value => String(value) === String(id))
const balance = value => value == null ? 0 : Number.isSafeInteger(value) && value >= 0 ? value : null
export const SALE_TTL = 3 * 86400000

export function removeListings(data, id, owner) {
  for (const chat of Object.values(data.chats || {})) {
    if (chat?.sales?.[id]?.user === owner) delete chat.sales[id]
  }
  const user = data.users?.[owner]
  if (user?.sales?.[id]?.user === owner) delete user.sales[id]
  if (user?.favorite != null && String(user.favorite) === String(id)) delete user.favorite
}

export function transferCharacters(data, moves) {
  if (!Array.isArray(moves) || !moves.length) return false
  const seen = new Set()
  for (const {id,from,to} of moves) {
    const key = String(id), source = data.users?.[from], target = data.users?.[to]
    if (!from || !to || from === to || seen.has(key) || !source || !target ||
        data.characters?.[key]?.user !== from || !owns(source,key)) return false
    seen.add(key)
  }
  for (const {id,from,to} of moves) {
    const key = String(id), source = data.users[from], target = data.users[to]
    source.characters = ids(source).filter(value => String(value) !== key)
    target.characters = [...ids(target).filter(value => String(value) !== key), key]
    data.characters[key].user = to
    removeListings(data,key,from)
  }
  return true
}

export function validSale(data,id,sale,now=Date.now()) {
  return Boolean(sale && Number.isSafeInteger(sale.price) && sale.price >= 2000 &&
    Number.isFinite(sale.time) && sale.time <= now && now-sale.time < SALE_TTL &&
    data.characters?.[id]?.user === sale.user && owns(data.users?.[sale.user],id))
}

export function purchaseCharacter(data,chatId,id,buyer,now=Date.now()) {
  const sale = data.chats?.[chatId]?.sales?.[id]
  if (!validSale(data,id,sale,now) || sale.user === buyer) return {ok:false,reason:'unavailable'}
  const b = data.users?.[buyer], s = data.users?.[sale.user]
  if (!b || !s) return {ok:false,reason:'unavailable'}
  const coin = balance(b.coin), bank = balance(b.bank), sellerCoin = balance(s.coin)
  if ([coin,bank,sellerCoin].includes(null) || !Number.isSafeInteger(coin+bank) ||
      !Number.isSafeInteger(sellerCoin+sale.price)) return {ok:false,reason:'invalid_balance'}
  if (coin+bank < sale.price) return {ok:false,reason:'insufficient'}
  const cash = Math.min(coin,sale.price)
  if (!transferCharacters(data,[{id,from:sale.user,to:buyer}])) return {ok:false,reason:'unavailable'}
  b.coin = coin-cash
  b.bank = bank-(sale.price-cash)
  s.coin = sellerCoin+sale.price
  return {ok:true,sale}
}

export function matchesConfirmation(message,request,now=Date.now()) {
  return Boolean(request?.messageId && request.expiresAt > now && request.chat === message.chat &&
    request.toConfirm === message.sender && (message.quoted?.key?.id || message.quoted?.id) === request.messageId &&
    message.text?.trim().toLowerCase() === 'aceptar')
}

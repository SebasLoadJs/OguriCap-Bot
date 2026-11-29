// Offline capability contract. No socket is constructed or opened.
export function normalizeBaileysModule(namespace){
 const fallback=namespace?.default
 const exports=Object.assign({},fallback&&['object','function'].includes(typeof fallback)?fallback:{},namespace||{})
 const makeWASocket=typeof namespace?.makeWASocket==='function'?namespace.makeWASocket:
  typeof fallback==='function'?fallback:typeof fallback?.default==='function'?fallback.default:fallback?.makeWASocket
 return {...exports,makeWASocket}
}
export const requiredExports=Object.freeze(['makeWASocket','useMultiFileAuthState','initAuthCreds','BufferJSON','proto','DisconnectReason','makeCacheableSignalKeyStore','jidNormalizedUser','jidDecode','areJidsSameUser','downloadContentFromMessage','generateWAMessage','generateForwardMessageContent','generateWAMessageFromContent','extractMessageContent','prepareWAMessageMedia','getAggregateVotesInPollMessage'])
export function inspectExportContract(namespace){
 const exports=normalizeBaileysModule(namespace)
 return {missing:requiredExports.filter(name=>exports[name]==null),
  legacyDefaultNamespace:Boolean(namespace?.default?.proto&&namespace?.default?.initAuthCreds),
  modernNamedExports:Boolean(namespace?.proto&&namespace?.initAuthCreds),
  legacySocket:typeof exports.makeWALegacySocket==='function'}
}

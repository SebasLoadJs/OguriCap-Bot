// Content debugging is explicit and local. Exact chat filter required; no wildcard.
export function diagnosticAllowed(chat,env=process.env){
 return env.LOG_DIAGNOSTIC_CONTENT==='1'&&typeof chat==='string'&&chat.length>0&&chat===env.LOG_DIAGNOSTIC_CHAT
}
export function diagnosticText(value,max=600){
 if(typeof value!=='string')return undefined
 return Array.from(value.slice(0,4096)
  .replace(/https?:\/\/[^\s]+/gi,'[URL]')
  .replace(/\bBearer\s+[^\s,;]+/gi,'Bearer [REDACTED]')
  .replace(/\b(?:password|passwd|token|api[_-]?key|authorization|secret|cookie|pairing[_-]?code)\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi,'[REDACTED]')
  .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,' ')
  .trim()).slice(0,max).join('')
}
export function messageDiagnostic(message,conn,reference,env=process.env){
 const chat=message?.chat||message?.key?.remoteJid
 const base={reference,chatType:message?.isGroup||String(chat||'').endsWith('@g.us')?'group':'private',
  instance:conn===global.conn?'main':'subbot',messageType:message?.mtype||Object.keys(message?.message||{})[0]}
 if(diagnosticAllowed(chat,env)){
  const sender=message?.sender||message?.key?.participant||chat
  if(typeof sender==='string')base.sender=sender
  base.pushname=message?.pushName
  // Only normalized text or a direct text conversation; no raw protocol objects, media, or keys.
  base.preview=message?.text||message?.message?.conversation||message?.message?.extendedTextMessage?.text
 }
 return base
}
export function diagnosticError(error,env=process.env){
 const result={errorType:error instanceof Error?error.name:typeof error}
 if(typeof error?.code==='string'&&/^[A-Z0-9_]{1,40}$/.test(error.code))result.errorCode=error.code
 if(env.LOG_DIAGNOSTIC_ERRORS==='1'){
  result.detail=diagnosticText(typeof error==='string'?error:error?.message)
  if(typeof error?.stack==='string'){
   // Only stack frame locations, not the original exception message.
   result.frames=error.stack.split('\n').filter(line=>/^\s+at\s/.test(line)).slice(0,5).map(line=>diagnosticText(line,200)).join(' | ')
  }
 }
 return result
}

import pino from 'pino'
import pretty from 'pino-pretty'
import {Chalk} from 'chalk'

const definitions=Object.freeze({
 SESSION_CONNECTED:{level:'info',category:'WhatsApp',message:'Cuenta conectada'},
 PLUGINS_LOADED:{level:'info',category:'Core',message:'Registro de plugins cargado'},
 COMMAND_COMPLETED:{level:'info',category:'Commands',message:'Comando completado'},
 COMMAND_FAILED:{level:'error',category:'Commands',message:'Comando fallido'},
 MESSAGE_RECEIVED:{level:'debug',category:'WhatsApp',message:'Mensaje recibido'}
})
const levels=new Set(['trace','debug','info','warn','error','fatal','silent'])
const types=new Set(['conversation','extendedTextMessage','imageMessage','videoMessage','audioMessage','stickerMessage','documentMessage','contactMessage','contactsArrayMessage','reactionMessage','protocolMessage','pollCreationMessage','interactiveResponseMessage'])
const isCount=value=>Number.isSafeInteger(value)&&value>=0&&value<=1000000000
// Only authenticated account fields; never treat a LID or device suffix as a phone number.
export function connectedAccount(socket){
 const user=socket?.user||{},me=socket?.authState?.creds?.me||{}
 let phone
 for(const candidate of [user.id,user.jid,me.id,me.jid]){
  const match=typeof candidate==='string'&&candidate.match(/^(\d{5,15})(?::\d+)?@s\.whatsapp\.net$/)
  if(match){phone='+'+match[1];break}
 }
 const pushname=[user.name,me.name,user.verifiedName,me.verifiedName].find(v=>typeof v==='string'&&v.trim())
 return {phone,pushname}
}
const cleanName=value=>typeof value==='string'?Array.from(value.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,' ').replace(/\s+/g,' ').trim()).slice(0,80).join(''):''
export function sanitizeEvent(code,context={}){
 if(!Object.hasOwn(definitions,code))return null
 const definition=definitions[code],safe={}
 if(code==='SESSION_CONNECTED'){
  safe.instance=context.instance==='subbot'?'subbot':'main'
  if(typeof context.phone==='string'&&/^\+\d{5,15}$/.test(context.phone))safe.phone=context.phone
  const name=cleanName(context.pushname)
  if(name)safe.pushname=name
 }
 if(code==='PLUGINS_LOADED'&&isCount(context.count))safe.count=context.count
 if(code==='COMMAND_COMPLETED'||code==='COMMAND_FAILED'){
  if(typeof context.plugin==='string'&&/^[a-zA-Z0-9_-]{1,80}\.js$/.test(context.plugin))safe.plugin=context.plugin
  if(typeof context.reference==='string'&&/^[a-f0-9]{8}$/.test(context.reference))safe.reference=context.reference
  if(isCount(context.durationMs))safe.durationMs=context.durationMs
 }
 if(code==='MESSAGE_RECEIVED'){
  safe.chatType=context.chatType==='group'?'group':'private'
  safe.instance=context.instance==='subbot'?'subbot':'main'
  safe.messageType=types.has(context.messageType)?context.messageType:'other'
 }
 return {eventCode:code,category:definition.category,severity:definition.level,message:definition.message,context:safe}
}
export function createOguriLogger({level=process.env.LOG_LEVEL||'info',format=process.env.LOG_FORMAT||'aurora',stream=process.stdout,capacity=512,onEvent}={}){
 if(!levels.has(level))level='info'
 if(!['json','pretty','aurora','silent'].includes(format))format='aurora'
 if(!Number.isSafeInteger(capacity)||capacity<1||capacity>2000)throw Error('Invalid log capacity')
 const ring=[],listeners=new Set()
 if(typeof onEvent==='function')listeners.add(onEvent)
 const color=stream.isTTY===true&&!process.env.CI&&!Object.hasOwn(process.env,'NO_COLOR')&&process.env.TERM!=='dumb'
 const paint=new Chalk({level:color?3:0})
 const prettyLine=pretty.prettyFactory({colorize:color,singleLine:true,translateTime:'HH:MM:ss',ignore:'pid,hostname,eventCode,category,severity,message,context',hideObject:true,
  messageFormat(log,key){
   const context=log.context||{}
   const detail=log.eventCode==='SESSION_CONNECTED'?[context.instance==='subbot'?'Subbot':'Principal','Número: '+(context.phone||'No disponible'),'Pushname: '+(context.pushname||'No disponible')].join(' · '):Object.entries(context).map(([k,v])=>k+'='+v).join(' · ')
   return paint.cyan.bold('['+log.category+']')+' '+String(log[key]||'')+(detail?'  '+paint.dim(detail):'')
  },
  customPrettifiers:{level(value){const name=({10:'TRACE',20:'DEBUG',30:'INFO',40:'WARN',50:'ERROR',60:'FATAL'})[value]||'INFO';const fn=value>=50?paint.bgRed.white.bold:value===40?paint.bgYellow.black.bold:paint.bgCyan.black.bold;return color?fn(' '+name.padEnd(5)+' '):'['+name+']'}}
 })
 let closed=false,blocked=false,dropped=0
 const drain=()=>{blocked=false}
 stream.on?.('drain',drain)
 const backend=pino({level:format==='silent'?'silent':level,base:null},{
  write(line){
   if(closed)return
   try{
    const raw=JSON.parse(line),event=sanitizeEvent(raw.eventCode,raw.context)
    if(!event)return
    const record={...event,timestamp:new Date(raw.time).toISOString()}
    // Keep authenticated account identity in local terminal/JSON output only.
    // Existing panel session records continue to use their own authorization.
    const retained=record.eventCode==='SESSION_CONNECTED'?{...record,context:{instance:record.context.instance}}:record
    ring.push(retained);if(ring.length>capacity)ring.shift()
    for(const listener of listeners){try{listener(structuredClone(retained))}catch{}}
    if(blocked){dropped++;return}
    const output=format==='json'?JSON.stringify(record)+'\n':prettyLine({...raw,msg:record.message,category:record.category,context:record.context})
    if(stream.write(output)===false)blocked=true
   }catch{dropped++}
  }
 })
 return {
  event(code,context){
   const event=sanitizeEvent(code,context)
   if(!closed&&event)backend[event.severity](event,event.message)
  },
  subscribe(listener){if(typeof listener!=='function')throw Error('Invalid subscriber');listeners.add(listener);return ()=>listeners.delete(listener)},
  recent(){return structuredClone(ring)},
  stats(){return {retained:ring.length,dropped}},
  close(){closed=true;listeners.clear();stream.off?.('drain',drain)}
 }
}
export const oguriLogger=createOguriLogger()
export const logEvent=(code,context)=>oguriLogger.event(code,context)

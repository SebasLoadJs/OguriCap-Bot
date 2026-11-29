import {logEvent} from './logger.js'
// No message text, phone numbers, group names, media or network lookups in operational logs.
export default async function printMessage(m,conn){
 if(!m||m.key?.fromMe)return
 logEvent('MESSAGE_RECEIVED',{chatType:m.isGroup?'group':'private',instance:conn===global.conn?'main':'subbot',messageType:m.mtype})
}

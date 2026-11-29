import test from 'node:test'
import assert from 'node:assert/strict'
import {Writable} from 'node:stream'
import {createOguriLogger,sanitizeEvent} from '../src/core/logging/logger.js'
test('structured events never retain raw content or identifiers',()=>{
 const data=sanitizeEvent('COMMAND_FAILED',{plugin:'tools-sticker.js',reference:'deadbeef',durationMs:22,token:'secret',text:'private',sender:'123@s.whatsapp.net'})
 assert.deepEqual(data.context,{plugin:'tools-sticker.js',reference:'deadbeef',durationMs:22})
 assert.equal(sanitizeEvent('UNKNOWN',{text:'private'}),null)
})
test('JSON and bounded history share the same safe event',()=>{
 const lines=[],observed=[]
 const stream=new Writable({write(chunk,enc,cb){lines.push(String(chunk));cb()}})
 const log=createOguriLogger({format:'json',stream,capacity:2,onEvent:e=>observed.push(e)})
 log.event('PLUGINS_LOADED',{count:170})
 log.event('COMMAND_FAILED',{plugin:'tools-sticker.js',durationMs:12,token:'secret'})
 log.event('COMMAND_COMPLETED',{plugin:'main-ping.js',durationMs:5})
 assert.equal(log.recent().length,2)
 assert.equal(observed.length,3)
 assert.equal(JSON.parse(lines[1]).eventCode,'COMMAND_FAILED')
 assert.ok(!lines.join('').includes('secret'))
 log.close()
})
test('plain terminal includes component and event without raw secrets',()=>{
 const lines=[],stream=new Writable({write(chunk,enc,cb){lines.push(String(chunk));cb()}})
 const log=createOguriLogger({format:'aurora',stream,level:'debug'})
 log.event('MESSAGE_RECEIVED',{chatType:'group',messageType:'imageMessage',text:'secret'})
 assert.match(lines.join(''),/WhatsApp[\s\S]*Mensaje recibido/)
 assert.ok(!lines.join('').includes('secret'))
 assert.ok(!lines.join('').includes('\x1b'))
 log.close()
})

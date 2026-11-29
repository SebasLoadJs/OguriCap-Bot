import test from 'node:test'
import assert from 'node:assert/strict'
import {Writable} from 'node:stream'
import {createOguriLogger,sanitizeEvent,connectedAccount} from '../src/core/logging/logger.js'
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
 assert.match(lines.join(''),/WhatsApp[\s\S]*Mensaje normalizado/)
 assert.ok(!lines.join('').includes('secret'))
 assert.ok(!lines.join('').includes('\x1b'))
 log.close()
})

test('connected account identifies the real phone and pushname, not device or LID digits',()=>{
 assert.deepEqual(connectedAccount({user:{id:'595981000000:17@s.whatsapp.net',name:'Oguri Cap'}}),{phone:'+595981000000',pushname:'Oguri Cap'})
 assert.equal(connectedAccount({user:{id:'123456789@lid'}}).phone,undefined)
 assert.equal(connectedAccount({user:{id:'123456789@lid'},authState:{creds:{me:{id:'595981000001@s.whatsapp.net',name:'Subbot'}}}}).phone,'+595981000001')
})
test('connection details appear locally but are excluded from shared history and panel subscribers',()=>{
 const lines=[],observed=[],stream=new Writable({write(chunk,enc,cb){lines.push(String(chunk));cb()}})
 const log=createOguriLogger({format:'aurora',stream,onEvent:e=>observed.push(e)})
 log.event('SESSION_CONNECTED',{instance:'subbot',phone:'+595981000000',pushname:'Oguri\nCap\x1b',token:'secret'})
 assert.match(lines.join(''),/Subbot.*Conectado a: Oguri Cap \(\+595981000000\)/)
 assert.ok(!lines.join('').includes('Pushname:'))
 assert.ok(!lines.join('').includes('secret'))
 assert.deepEqual(log.recent()[0].context,{instance:'subbot'})
 assert.deepEqual(observed[0].context,{instance:'subbot'})
 log.close()
})

test('diagnostic previews and errors are local, bounded and absent from retained records',()=>{
 const lines=[],seen=[],stream=new Writable({write(chunk,enc,cb){lines.push(String(chunk));cb()}})
 const log=createOguriLogger({format:'json',stream,level:'trace',onEvent:e=>seen.push(e)})
 log.event('MESSAGE_RECEIVED',{reference:'deadbeef',sender:'595981000000@s.whatsapp.net',pushname:'Tester',preview:'#ping token=secret',messageType:'conversation'})
 log.event('HANDLER_FAILED',{reference:'deadbeef',errorType:'TypeError',detail:'provider failed token=secret'})
 assert.match(lines[0],/#ping/)
 assert.match(lines[1],/provider failed/)
 assert.ok(!lines.join('').includes('token=secret'))
 assert.ok(!JSON.stringify(seen).includes('#ping'))
 assert.ok(!JSON.stringify(log.recent()).includes('provider failed'))
 log.close()
})

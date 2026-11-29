import test from 'node:test'
import assert from 'node:assert/strict'
import {presentEvent} from '../src/core/logging/presentation.js'
import ping from '../plugins/main-ping.js'
test('human output uses readable labels and preserves useful diagnostics',()=>{
 assert.equal(presentEvent({eventCode:'SESSION_CONNECTED',context:{instance:'main',pushname:'OguriCap',phone:'+595981000000'}}),'Bot principal conectado a: OguriCap (+595981000000)')
 assert.match(presentEvent({eventCode:'COMMAND_FAILED',context:{command:'play',durationMs:150,reference:'deadbeef',errorCode:'ETIMEDOUT'}}),/play.*150 ms.*deadbeef.*ETIMEDOUT/)
 assert.match(presentEvent({eventCode:'COMMAND_BLOCKED',context:{command:'menu',reason:'admin'}}),/administrador/)
})
test('ping uses an awaited reply and edit without external shell commands',async()=>{
 const messages=[],m={chat:'test'}
 await ping(m,{conn:{reply:async(chat,text)=>{messages.push(text);return {key:{id:'1'}}},sendMessage:async(chat,data)=>{messages.push(data.text)}}})
 assert.equal(messages.length,2)
 assert.match(messages[1],/Pong.*[\s\S]*Envío de respuesta: \d+ ms/)
})
test('ping falls back when message edit is unavailable',async()=>{
 const messages=[]
 await ping({chat:'test'},{conn:{reply:async(chat,text)=>{messages.push(text);return {key:{id:'1'}}},sendMessage:async()=>{throw Error('unsupported')}}})
 assert.equal(messages.length,2)
 assert.match(messages[1],/Tiempo activo/)
})

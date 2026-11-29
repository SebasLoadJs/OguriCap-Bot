import test from 'node:test'
import assert from 'node:assert/strict'
import {permitsPrivateCommand,shouldRestrictPrivate} from '../src/core/commands/private-policy.js'
import {acquireMessageTurn} from '../src/core/commands/message-queue.js'
test('DM permissions use exact commands and preserve private sticker library flows',()=>{
 for(const c of ['ping','menu','importarcoleccion','exportarcoleccion','publicarpack'])assert.equal(permitsPrivateCommand(c),true)
 for(const c of ['spam','play','ping-other','xmenu','play ping'])assert.equal(permitsPrivateCommand(c),false)
})
test('anti-private allowlisted users continue, not return early',()=>{
 const settings={antiPrivate:true,antiPrivateAllowlist:['allowed']}
 const equals=(a,b)=>a===b
 assert.equal(shouldRestrictPrivate({settings,sender:'allowed',equals}),false)
 assert.equal(shouldRestrictPrivate({settings,sender:'other',equals}),true)
 assert.equal(shouldRestrictPrivate({settings,sender:'other',group:true,equals}),false)
})
test('optional queue actually waits, caps waiting and releases exactly once',async()=>{
 const sock={},first=await acquireMessageTurn(sock)
 let entered=false
 const pending=acquireMessageTurn(sock,{maxWaiting:1}).then(release=>{entered=true;return release})
 await assert.rejects(acquireMessageTurn(sock,{maxWaiting:1}),/MESSAGE_QUEUE_FULL/)
 assert.equal(entered,false)
 first();first()
 const second=await pending
 assert.equal(entered,true)
 second()
 const third=await acquireMessageTurn(sock);third()
})
test('timed-out queued messages do not execute later',async()=>{
 const sock={},first=await acquireMessageTurn(sock)
 await assert.rejects(acquireMessageTurn(sock,{timeoutMs:5}),/MESSAGE_QUEUE_TIMEOUT/)
 first()
 const next=await acquireMessageTurn(sock);next()
})

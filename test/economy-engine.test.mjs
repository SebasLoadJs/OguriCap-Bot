import test from 'node:test'
import assert from 'node:assert/strict'
import { parseAmount,moveBalance,transferBank,awardWork } from '../lib/economy-engine.js'
import withdraw from '../plugins/rpg-withdraw.js'
import deposit from '../plugins/rpg-deposit.js'
import pay from '../plugins/rpg-givecoins.js'

test('strict amounts reject negatives, decimals, scientific notation and unsafe integers',()=>{
 for(const amount of ['-100','1.5','1e5','1x','Infinity','9007199254740992','0','']) assert.equal(parseAmount(amount,100),null)
 assert.equal(parseAmount('all',100,{allowAll:true}),100)
 assert.equal(parseAmount('9',100,{minimum:10}),null)
})
test('bank changes preserve total and reject invalid balances without mutation',()=>{
 const u={coin:100,bank:200}
 assert.equal(moveBalance(u,'coin','bank','all').ok,true)
 assert.deepEqual(u,{coin:0,bank:300})
 assert.equal(moveBalance(u,'bank','coin','-200').ok,false)
 assert.equal(moveBalance(u,'bank','coin','301').ok,false)
 assert.deepEqual(u,{coin:0,bank:300})
 assert.equal(moveBalance(u,'bank','coin','100').ok,true)
 assert.deepEqual(u,{coin:100,bank:200})
 const bad={coin:NaN,bank:1};assert.equal(moveBalance(bad,'bank','coin','1').ok,false);assert.ok(Number.isNaN(bad.coin))
})
test('transfer preserves balances, rejects self, invalid amount and overflow',()=>{
 const users={a:{bank:100},b:{bank:10}}
 for(const args of [['a','a','10'],['a','b','-10'],['a','b','9'],['a','b','101'],['a','c','10']]) assert.equal(transferBank(users,...args).ok,false)
 assert.deepEqual(users,{a:{bank:100},b:{bank:10}})
 assert.equal(transferBank(users,'a','b','30').ok,true)
 assert.deepEqual(users,{a:{bank:70},b:{bank:40}})
 users.b.bank=Number.MAX_SAFE_INTEGER
 assert.equal(transferBank(users,'a','b','10').ok,false)
 assert.equal(users.a.bank,70)
})
test('work commits reward and cooldown together',()=>{
 const user={coin:10}
 assert.equal(awardWork(user,2000,1000).ok,true)
 assert.equal(user.coin,2010)
 assert.equal(user.lastwork,121000)
 assert.equal(awardWork(user,2000,1001).reason,'cooldown')
 assert.equal(user.coin,2010)
})
test('real bank commands reject negative withdrawals and invalid payments',async()=>{
 const old=global.db
 const users={a:{coin:100,bank:200},'1234567@s.whatsapp.net':{bank:0}}
 global.db={data:{users,chats:{g:{economy:true}}}}
 const replies=[],m={chat:'g',sender:'a',isGroup:true,mentionedJid:['1234567@s.whatsapp.net'],reply:async t=>replies.push(t)}
 const conn={reply:async (...args)=>replies.push(args[1])}
 try {
  await withdraw(m,{conn,args:['-100']})
  await pay(m,{conn,args:['foo']})
  assert.deepEqual(users.a,{coin:100,bank:200})
  await deposit(m,{conn,args:['all']})
  assert.deepEqual(users.a,{coin:0,bank:300})
  await pay(m,{conn,args:['10']})
  assert.equal(users.a.bank,290)
  assert.equal(users['1234567@s.whatsapp.net'].bank,10)
 } finally {global.db=old}
})

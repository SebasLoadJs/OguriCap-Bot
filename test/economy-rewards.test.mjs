import test from 'node:test'
import assert from 'node:assert/strict'
import { claimPeriodicReward } from '../lib/economy-engine.js'
import daily from '../plugins/rpg-daily.js'

test('periodic rewards preserve original amounts and block duplicate claims',()=>{
 for(const [kind,gap,amount,minExp] of [['daily',86400000,20000,20],['weekly',604800000,40000,50],['monthly',2592000000,60000,100]]){
  const u={coin:100,exp:0}, now=1800000000000
  const result=claimPeriodicReward(u,kind,now,()=>0)
  assert.equal(result.amount,amount);assert.equal(result.experience,minExp)
  assert.equal(u.coin,100+amount)
  const before=structuredClone(u)
  assert.equal(claimPeriodicReward(u,kind,now+gap-1).reason,'cooldown')
  assert.deepEqual(u,before)
  assert.equal(claimPeriodicReward(u,kind,now+gap,()=>0).amount,amount+5000)
 }
})
test('global cooldown and streak expiration are enforced',()=>{
 const now=1800000000000, gap=86400000
 const u={coin:0,exp:0,streak:10,lastDaily:0,lastDailyGlobal:now-gap+1}
 assert.equal(claimPeriodicReward(u,'daily',now).reason,'cooldown')
 u.lastDailyGlobal=now-gap*2
 const result=claimPeriodicReward(u,'daily',now,()=>0)
 assert.equal(result.lost,true);assert.equal(result.streak,1)
})
test('overflow or corrupted data never partially award rewards',()=>{
 const u={coin:Number.MAX_SAFE_INTEGER,exp:0},before=structuredClone(u)
 assert.equal(claimPeriodicReward(u,'daily',1800000000000,()=>0).ok,false)
 assert.deepEqual(u,before)
})
test('real daily handler commits exactly once even if reply fails',async()=>{
 const old=global.db,u={coin:0,exp:0}
 global.db={data:{users:{a:u},chats:{g:{economy:true}}}}
 const m={chat:'g',sender:'a',isGroup:true,reply:async()=>{}},conn={reply:async()=>{throw Error('offline')}}
 try {
  await assert.rejects(daily(m,{conn}))
  assert.equal(u.coin,20000)
  await daily(m,{conn})
  assert.equal(u.coin,20000)
 } finally {global.db=old}
})

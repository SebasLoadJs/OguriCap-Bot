import test from 'node:test'
import assert from 'node:assert/strict'
import {premiumStatus,premiumQuote,buyPremium,updatePremium,expirePremium,listPremiumUsers} from '../lib/premium-engine.js'
const now=1700000000000
test('expiry is enforced immediately and legacy permanent grants remain valid',()=>{
 assert.equal(premiumStatus({premium:true,premiumTime:now},{now}).active,false)
 assert.equal(premiumStatus({premium:true,premiumTime:now+1},{now}).active,true)
 assert.equal(premiumStatus({premium:true,premiumTime:0},{now}).source,'legacy_permanent')
 assert.equal(premiumStatus({premium:true,premiumTime:'invalid'},{now}).active,false)
 assert.equal(premiumStatus({}, {sender:'123:2@s.whatsapp.net',allowlist:['+123'],now}).active,true)
 assert.equal(premiumStatus({}, {sender:'123@lid',allowlist:['+123'],now}).active,false)
})
test('invalid purchase quantities cannot mint coins or mutate membership',()=>{
 const user={coin:5000,bank:5000,premium:false,premiumTime:0}
 const before={...user}
 for(const count of ['-1','0','0.1','Infinity','1e2','99999999999999999'])assert.equal(buyPremium(user,count,'h',{now}).ok,false)
 assert.equal(buyPremium(user,'1','__proto__',{now}).ok,false)
 assert.deepEqual(user,before)
})
test('purchase charges exact legacy price plus fee and extends active membership',()=>{
 const user={coin:500,bank:2000,premium:true,premiumTime:now+1000}
 const result=buyPremium(user,'1','h',{now})
 assert.equal(result.ok,true)
 assert.equal(result.total,1020)
 assert.equal(user.coin,0)
 assert.equal(user.bank,1480)
 assert.equal(user.premiumTime,now+3601000)
})
test('insufficient funds and permanent access never charge the user',()=>{
 const user={coin:5,bank:5,premium:false,premiumTime:0}
 assert.equal(buyPremium(user,1,'d',{now}).reason,'insufficient')
 assert.equal(user.coin,5)
 assert.equal(buyPremium(user,1,'h',{now,owner:true}).reason,'permanent')
 assert.equal(premiumQuote(1,'m').total,51000)
})

test('admin grants extend or replace safely without charging balances',()=>{
 const user={coin:12,bank:20,premium:true,premiumTime:now+1000}
 assert.equal(updatePremium(user,{mode:'extend',amount:1,unit:'d',now}).expiresAt,now+86401000)
 assert.equal(updatePremium(user,{mode:'replace',amount:1,unit:'d',now}).expiresAt,now+86400000)
 const before={...user}
 assert.equal(updatePremium(user,{mode:'extend',amount:-1,now}).ok,false)
 assert.deepEqual(user,before)
 assert.equal(updatePremium(user,{mode:'permanent',now}).ok,true)
 assert.equal(user.premiumTime,0)
 assert.equal(updatePremium(user,{mode:'extend',amount:1,now}).reason,'permanent')
 assert.equal(updatePremium(user,{mode:'revoke',now}).ok,true)
 assert.equal(user.premium,false)
 assert.equal(user.coin,12)
})
test('expiry cleanup is idempotent and preserves permanent memberships',()=>{
 const user={premium:true,premiumTime:now}
 assert.equal(expirePremium(user,now),true)
 assert.equal(expirePremium(user,now),false)
 assert.equal(expirePremium({premium:true,premiumTime:0},now),false)
})
test('active list excludes expired grants and deduplicates configured permanent users',()=>{
 const users={'111@s.whatsapp.net':{premium:true,premiumTime:now},'222@s.whatsapp.net':{premium:true,premiumTime:now+100},'333@s.whatsapp.net':{premium:true,premiumTime:0}}
 const list=listPremiumUsers(users,['+222'],now)
 assert.equal(list.length,2)
 assert.equal(list.find(x=>x.jid==='222@s.whatsapp.net').source,'allowlist')
 assert.equal(list.find(x=>x.jid==='333@s.whatsapp.net').expiresAt,null)
})

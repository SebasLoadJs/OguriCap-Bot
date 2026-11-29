import test from 'node:test'
import assert from 'node:assert/strict'
import {premiumStatus,premiumQuote,buyPremium} from '../lib/premium-engine.js'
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

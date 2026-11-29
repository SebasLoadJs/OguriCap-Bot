import test from 'node:test'
import assert from 'node:assert/strict'
import { transferCharacters,purchaseCharacter,matchesConfirmation,SALE_TTL } from '../lib/gacha-inventory.js'
const fixture=()=>({users:{a:{coin:10,characters:[1],favorite:1},b:{coin:1000,bank:4000,characters:['2']}},characters:{1:{user:'a'},2:{user:'b'}},chats:{g:{sales:{1:{user:'a',price:2000,time:100}}},h:{sales:{1:{user:'a',price:3000,time:100}}}}})
test('purchase preserves total balance and clears all stale listings',()=>{
 const data=fixture()
 assert.equal(purchaseCharacter(data,'g','1','b',200).ok,true)
 assert.equal(data.users.a.coin,2010)
 assert.equal(data.users.b.coin,0)
 assert.equal(data.users.b.bank,3000)
 assert.deepEqual(data.users.a.characters,[])
 assert.deepEqual(data.users.b.characters,['2','1'])
 assert.equal(data.characters[1].user,'b')
 assert.equal(data.users.a.favorite,undefined)
 assert.deepEqual(data.chats.h.sales,{})
})
test('invalid or expired sales leave state unchanged',()=>{
 for(const mutate of [d=>d.characters[1].user='b',d=>delete d.users.a,d=>d.users.b.coin=-1,d=>d.chats.g.sales[1].price=NaN]){
  const d=fixture();mutate(d);const before=structuredClone(d)
  assert.equal(purchaseCharacter(d,'g','1','b',200).ok,false);assert.deepEqual(d,before)
 }
 const d=fixture(),before=structuredClone(d)
 assert.equal(purchaseCharacter(d,'g','1','b',100+SALE_TTL).ok,false);assert.deepEqual(d,before)
})
test('transfers are validated in full before changes',()=>{
 const d=fixture(),before=structuredClone(d)
 assert.equal(transferCharacters(d,[{id:1,from:'a',to:'b'},{id:2,from:'a',to:'b'}]),false)
 assert.deepEqual(d,before)
 assert.equal(transferCharacters(d,[{id:1,from:'a',to:'a'}]),false)
 assert.equal(transferCharacters(d,[{id:1,from:'a',to:'b'},{id:2,from:'b',to:'a'}]),true)
 assert.deepEqual(d.users.a.characters,['2'])
})
test('confirmation requires same user, group, exact quote and valid time',()=>{
 const r={toConfirm:'a',chat:'g',messageId:'req',expiresAt:1000}
 const m={sender:'a',chat:'g',text:'Aceptar',quoted:{id:'req'}}
 assert.equal(matchesConfirmation(m,r,500),true)
 for(const bad of [{...m,quoted:null},{...m,sender:'b'},{...m,chat:'h'},{...m,quoted:{id:'old'}}]) assert.equal(matchesConfirmation(bad,r,500),false)
 assert.equal(matchesConfirmation(m,r,1000),false)
})

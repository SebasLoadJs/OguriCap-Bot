import test from 'node:test'
import assert from 'node:assert/strict'
import { serializeState, trackedCollection } from '../lib/database-persistence.js'
process.env.POSTGRES_PASSWORD ||= 'unit-test-only'
const { Database, default: singleton } = await import('../lib/database.js')
test.after(async()=>{await singleton.pool.end()})
function mockDb({fail=false,onQuery}={}) {
 const calls=[]
 const client={query:async(sql,params)=>{
  calls.push({sql,params})
  if(onQuery) await onQuery(sql,params)
  if(fail && sql.includes('__never__')) throw Error('test')
  if(fail && params?.[0]==='__oguri_extra') throw Error('extra failed')
  return {rows:[]}
 },release:()=>{calls.push({sql:'release'})}}
 const db=new Database({pool:{connect:async()=>client}})
 db.data.users=db._makeCollectionProxy(db._rawUsers,db._dirtyUsers)
 db.data.chats=db._makeCollectionProxy(db._rawChats,db._dirtyChats)
 return {db,calls}
}
test('nested inventory changes and deleted favorites are marked dirty',()=>{
 const dirty=new Set(), raw={a:{characters:[1],favorite:1}}
 const users=trackedCollection(raw,dirty)
 users.a.characters.push(2)
 assert.equal(dirty.has('a'),true)
 dirty.clear()
 delete users.a.favorite
 assert.equal(dirty.has('a'),true)
})
test('aliases serialize independently without false circular markers',()=>{
 const shared=[1,2], cycle={};cycle.self=cycle
 assert.deepEqual(JSON.parse(serializeState({a:shared,b:shared,cycle})),{a:[1,2],b:[1,2],cycle:{self:'[Circular]'}})
})
test('actual Database rolls back all SQL and retains dirty keys after failure',async()=>{
 const {db,calls}=mockDb({fail:true})
 db.data.users.a={coin:100};db.data.chats.g={sales:{}}
 await assert.rejects(db.write(),/extra failed/)
 assert.deepEqual(calls.map(x=>x.sql).filter(x=>['BEGIN','COMMIT','ROLLBACK','release'].includes(x)),['BEGIN','ROLLBACK','release'])
 assert.equal(db._dirtyUsers.has('a'),true);assert.equal(db._dirtyChats.has('g'),true)
})
test('actual Database serializes writes and retains mutations during a flush',async()=>{
 let entered,release
 const started=new Promise(r=>entered=r),gate=new Promise(r=>release=r)
 let blocked=false
 const {db,calls}=mockDb({onQuery:async(sql)=>{
  if(!blocked && sql.includes('INSERT INTO whatsapp_users')) {blocked=true;entered();await gate}
 }})
 db.data.users.a={coin:100,characters:['1']}
 db.data.characters={1:{user:'a'}}
 const first=db.write()
 await started
 db.data.users.a.coin=200
 db.data.users.a.characters.push('2')
 db.data.characters[2]={user:'a'}
 const second=db.savePanel()
 assert.equal(calls.filter(x=>x.sql==='BEGIN').length,1)
 release();await Promise.all([first,second])
 const users=calls.filter(x=>x.sql.includes('INSERT INTO whatsapp_users'))
 assert.equal(users.length,2)
 assert.equal(JSON.parse(users[0].params[2][0]).coin,100)
 assert.equal(JSON.parse(users[1].params[2][0]).coin,200)
 const extras=calls.filter(x=>x.params?.[0]==='__oguri_extra').map(x=>JSON.parse(x.params[1]))
 assert.equal(extras[0].characters[2],undefined)
 assert.equal(extras[1].characters[2].user,'a')
 assert.equal(calls.filter(x=>x.sql==='COMMIT').length,2)
 assert.equal(db._dirtyUsers.size,0)
})

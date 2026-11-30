import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { getJwtAuth } from '../services/middleware/core.js'
import { handleBot } from '../services/routes/bot.js'
import { handleSubbots } from '../services/routes/subbots.js'

const oldDb=global.db, oldSecret=process.env.JWT_SECRET
process.env.JWT_SECRET='unit-test-secret-not-for-production'
const users={1:{username:'admin',rol:'admin',activo:true},2:{username:'member',rol:'usuario',activo:true},3:{username:'disabled',rol:'admin',activo:false}}
const token=(username,extra={},algorithm='HS256')=>jwt.sign({sub:username,...extra},process.env.JWT_SECRET,{algorithm,expiresIn:'5m'})
const request=(username,method='GET',extra={})=>({method,headers:username?{authorization:'Bearer '+token(username,extra)}:{}})
const response=()=>({headers:{},setHeader(k,v){this.headers[k]=v},end(body){this.body=JSON.parse(body)}})
test.beforeEach(()=>{global.db={data:{usuarios:users}}})
test.after(()=>{global.db=oldDb;if(oldSecret===undefined)delete process.env.JWT_SECRET;else process.env.JWT_SECRET=oldSecret})
test('inactive users, malformed cookies and alternate JWT algorithms are rejected',async()=>{
 assert.equal((await getJwtAuth(request('disabled'))).status,403)
 assert.equal((await getJwtAuth({headers:{cookie:'auth_token=%zz'}})).status,401)
 assert.equal((await getJwtAuth({headers:{authorization:'Bearer '+token('admin',{},'HS384')}})).ok,false)
})
test('revoked tokens and unavailable revocation store fail closed',async()=>{
 global.db.pool={query:async()=>({rows:[{}]})}
 assert.equal((await getJwtAuth(request('admin','GET',{jti:'revoked'}))).status,401)
 global.db.pool={query:async()=>{throw Error('offline')}}
 assert.equal((await getJwtAuth(request('admin','GET',{jti:'unknown'}))).status,503)
})
test('main bot administrative endpoints reject anonymous and ordinary users',async()=>{
 const endpoints=[['POST','send'],['POST','broadcast'],['GET','config'],['GET','auth/qr'],['GET','qr'],['GET','main/qr'],['POST','main/qr'],['POST','auth/pair'],['GET','main/pairing-code'],['POST','main/method']]
 for(const [method,path] of endpoints){
  for(const [username,status] of [[null,401],['member',403]]){
   const res=response()
   await handleBot({req:request(username,method),res,url:new URL('http://localhost/api/bot/'+path),panelDb:{}})
   assert.equal(res.statusCode,status,path)
  }
 }
 const res=response()
 await handleBot({req:request('admin'),res,url:new URL('http://localhost/api/bot/auth/qr'),panelDb:{}})
 assert.equal(res.statusCode,200);assert.equal(res.headers['Cache-Control'],'no-store')
})
test('subbot QR requires ownership or administrative privileges',async()=>{
 const panelDb={subbots:{123:{code:'123',usuario:'admin',qr_data:'test'}}}
 const res=response()
 await handleSubbots({req:request('member'),res,url:new URL('http://localhost/api/subbots/123/qr'),panelDb})
 assert.equal(res.statusCode,403)
})

 test('all main QR aliases protect credentials and prevent caching; status does not expose QR',async()=>{
 const previous=global.panelApiMainQr
 global.panelApiMainQr='synthetic-qr-not-a-real-credential'
 try {
  for(const path of ['auth/qr','qr','main/qr']){
   const res=response()
   await handleBot({req:request('admin'),res,url:new URL('http://localhost/api/bot/'+path),panelDb:{}})
   assert.equal(res.statusCode,200,path)
   assert.equal(res.headers['Cache-Control'],'no-store',path)
   assert.equal(res.body.qr,global.panelApiMainQr,path)
  }
  const res=response()
  await handleBot({req:request('member'),res,url:new URL('http://localhost/api/bot/status'),panelDb:{}})
  assert.equal(res.statusCode,200)
  assert.equal(JSON.stringify(res.body).includes(global.panelApiMainQr),false)
 }finally{global.panelApiMainQr=previous}
})

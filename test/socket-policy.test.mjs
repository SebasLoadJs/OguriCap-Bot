import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { authenticateSocket,canReceiveSubbot,canReceiveNotification,publicBotStatus } from '../services/socket-policy.js'
test('subbot owner and admin access only',()=>{
 const alice={username:'alice',rol:'usuario'},bob={username:'bob',rol:'usuario'},admin={username:'root',rol:'admin'}
 assert.equal(canReceiveSubbot(alice,{usuario:'alice'}),true)
 assert.equal(canReceiveSubbot(bob,{usuario:'alice'}),false)
 assert.equal(canReceiveSubbot(admin,undefined),true)
 assert.equal(canReceiveSubbot(alice,undefined),false)
})
test('notifications respect recipient and role',()=>{
 const user={username:'alice',rol:'usuario'}
 assert.equal(canReceiveNotification(user,{para:'bob'}),false)
 assert.equal(canReceiveNotification(user,{targetRoles:['admin']}),false)
 assert.equal(canReceiveNotification(user,{para:'alice'}),true)
 assert.equal(canReceiveNotification(user,{}),true)
})
test('ordinary users receive status without linking secrets',()=>{
 assert.deepEqual(publicBotStatus({connected:true,phone:'private',qrCode:'private',pairingCode:'private',pairingPhone:'private'}),{connected:true,phone:null,qrCode:null,pairingCode:null,pairingPhone:null})
})
test('socket authentication rejects absent, expired and inactive accounts',async()=>{
 const old=global.db,secret=process.env.JWT_SECRET
 process.env.JWT_SECRET='test-only-key'
 global.db={data:{usuarios:{1:{username:'alice',rol:'usuario',activo:true},2:{username:'bob',rol:'admin',activo:false}}}}
 try {
  const sign=(sub,expiresIn)=>jwt.sign({sub},process.env.JWT_SECRET,{expiresIn})
  assert.equal(await authenticateSocket(''),null)
  assert.equal(await authenticateSocket(sign('alice',-1)),null)
  assert.equal(await authenticateSocket(sign('bob',60)),null)
  assert.equal((await authenticateSocket(sign('alice',60))).rol,'usuario')
 }finally{global.db=old;if(secret===undefined)delete process.env.JWT_SECRET;else process.env.JWT_SECRET=secret}
})

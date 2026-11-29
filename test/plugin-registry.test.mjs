import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,writeFile,unlink,rm,symlink} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createPluginRegistry} from '../src/core/commands/plugin-registry.js'
import {resolvePluginKey,pluginState,setPluginState} from '../src/core/commands/plugin-policy.js'
import {createConnectionRevision} from '../lib/connection-health.js'
test('registry loads actual modules, preserves last good plugin and removes deleted files',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'oguri-registry-'))
 let plugins={},errors=[]
 const registry=createPluginRegistry({directory,getPlugins:()=>plugins,publish:p=>plugins=p,onError:(name,e)=>errors.push(name)})
 try{
  await writeFile(join(directory,'package.json'),'{"type":"module"}')
  await writeFile(join(directory,'b.js'),'export default function b(){}')
  await writeFile(join(directory,'a.js'),'export default function a(){}')
  await symlink(join(directory,'a.js'),join(directory,'link.js'))
  const original=await import((await import('node:url')).pathToFileURL(join(directory,'a.js')).href)
  await registry.initialize()
  assert.equal(plugins['a.js'],original.default)
  assert.deepEqual(Object.keys(plugins),['a.js','b.js'])
  const prior=plugins['a.js']
  await writeFile(join(directory,'a.js'),'export default !!!!')
  assert.equal(await registry.reload('a.js'),false)
  assert.equal(plugins['a.js'],prior)
  assert.deepEqual(errors,['a.js'])
  await writeFile(join(directory,'a.js'),'export default function updated(){}')
  await Promise.all([registry.reload('a.js'),registry.reload('a.js')])
  assert.equal(plugins['a.js'].name,'updated')
  await unlink(join(directory,'a.js'));await registry.reload('a.js')
  assert.equal(plugins['a.js'],undefined)
  assert.equal(await registry.reload('../b.js'),false)
 }finally{await rm(directory,{recursive:true,force:true})}
})
test('plugin state survives reload and both legacy stores are reconciled',()=>{
 const plugins={'a.js':()=>{},'abc.js':()=>{}},data={panel:{disabledPlugins:{'a.js':{disabled:true}}}}
 assert.equal(resolvePluginKey(plugins,'a'),'a.js')
 assert.equal(resolvePluginKey({'abc.js':1,'abd.js':2},'ab'),null)
 assert.equal(resolvePluginKey(plugins,''),null)
 assert.equal(pluginState(data,'a.js',plugins['a.js']).disabled,true)
 setPluginState(data,plugins,'a.js',false)
 assert.equal(pluginState(data,'a.js',Object.assign(()=>{},{disabled:true})).disabled,false)
 setPluginState(data,plugins,'a.js',true,'Maintenance')
 assert.equal(pluginState(data,'a.js',()=>{}).message,'Maintenance')
})
test('old asynchronous connection transitions become stale',()=>{
 const revision=createConnectionRevision(),socket={}
 const close=revision(socket,'close')
 assert.equal(close(),true)
 const duplicate=revision(socket,'close')
 assert.equal(close(),true)
 assert.equal(duplicate(),true)
 const open=revision(socket,'open')
 assert.equal(close(),false)
 assert.equal(open(),true)
 assert.equal(revision(socket,undefined)(),true)
 assert.equal(open(),true)
})

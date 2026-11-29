import test from 'node:test'
import assert from 'node:assert/strict'
import {persistPluginState,pluginState} from '../src/core/commands/plugin-policy.js'
test('failed persistence restores previous plugin policy and legacy entry',async()=>{
 const plugin=()=>{},plugins={'a.js':plugin},legacy={disabled:true,message:'paused'}
 const db={data:{panel:{disabledPlugins:{'a.js':legacy}}},write:async()=>{throw Error('offline')}}
 await assert.rejects(persistPluginState(db,()=>plugins,'a.js',false),/offline/)
 assert.equal(pluginState(db.data,'a.js',plugin).disabled,true)
 assert.equal(db.data.panel.disabledPlugins['a.js'],legacy)
 assert.equal(Object.hasOwn(plugin,'disabled'),false)
})
test('concurrent changes use one write at a time and final change wins',async()=>{
 const plugins={'a.js':()=>{}},seen=[]
 let unlock,started
 const ready=new Promise(r=>{started=r})
 const db={data:{},write:async()=>{seen.push(pluginState(db.data,'a.js',plugins['a.js']).disabled);if(seen.length===1){started();await new Promise(r=>{unlock=r})}}}
 const first=persistPluginState(db,()=>plugins,'a.js',true)
 await ready
 const second=persistPluginState(db,()=>plugins,'a.js',false)
 assert.deepEqual(seen,[true])
 unlock()
 await Promise.all([first,second])
 assert.deepEqual(seen,[true,false])
 assert.equal(pluginState(db.data,'a.js',plugins['a.js']).disabled,false)
})
test('database write unavailable or false is not reported as success',async()=>{
 const plugins={'a.js':()=>{}}
 await assert.rejects(persistPluginState({data:{}},()=>plugins,'a.js',true),/unavailable/)
 const db={data:{},write:async()=>false}
 await assert.rejects(persistPluginState(db,()=>plugins,'a.js',true),/Write failed/)
 assert.equal(pluginState(db.data,'a.js',plugins['a.js']).disabled,false)
})

// Stable filenames are the identity; do not resolve an ambiguous fragment.
export function resolvePluginKey(plugins,name){
 if(typeof name!=='string'||!name.trim())return null
 const keys=Object.keys(plugins||{}),term=name.trim().toLowerCase()
 const exact=keys.filter(k=>k.toLowerCase()===term||k.toLowerCase()===term+'.js')
 if(exact.length)return exact.length===1?exact[0]:null
 const partial=keys.filter(k=>k.toLowerCase().includes(term))
 return partial.length===1?partial[0]:null
}
export function pluginState(data,name,plugin){
 const stored=data?.disabledPlugins?.[name]??data?.panel?.disabledPlugins?.[name]
 return {disabled:stored==null?plugin?.disabled===true:stored.disabled===true,message:stored?.message??null,disabledAt:stored?.disabledAt??null}
}
export function setPluginState(data,plugins,name,disabled,message=null,by='owner'){
 if(!data||!Object.hasOwn(plugins||{},name)||typeof disabled!=='boolean')throw Error('Invalid plugin state')
 data.disabledPlugins||={}
 if(disabled)data.disabledPlugins[name]={disabled:true,message:typeof message==='string'?message.trim().slice(0,500)||null:null,disabledAt:new Date().toISOString(),disabledBy:by}
 else data.disabledPlugins[name]={disabled:false}
 if(data.panel?.disabledPlugins)delete data.panel.disabledPlugins[name]
 try{plugins[name].disabled=disabled}catch{}
 return pluginState(data,name,plugins[name])
}

// Serialize administrative changes across both entry points. Restore the previous
// in-memory policy on failure; the database itself must provide atomic writes.
const writes=new WeakMap()
export function persistPluginState(db,getPlugins,name,disabled,message=null,by='owner'){
 if(!db||typeof db.write!=='function')return Promise.reject(Error('Database unavailable'))
 const previous=writes.get(db)||Promise.resolve()
 const task=previous.catch(()=>{}).then(async()=>{
  const data=db.data,plugins=getPlugins()
  if(!data||!Object.hasOwn(plugins||{},name))throw Error('Plugin unavailable')
  const root=data.disabledPlugins,legacy=data.panel?.disabledPlugins
  const oldRoot=root?.[name],oldLegacy=legacy?.[name]
  const hadRoot=Object.hasOwn(root||{},name),hadLegacy=Object.hasOwn(legacy||{},name)
  const plugin=plugins[name],hadFlag=Object.hasOwn(plugin,'disabled'),oldFlag=plugin.disabled
  const state=setPluginState(data,plugins,name,disabled,message,by)
  try{
   if(await db.write()===false)throw Error('Write failed')
   return state
  }catch(error){
   if(hadRoot)data.disabledPlugins[name]=oldRoot
   else delete data.disabledPlugins[name]
   if(hadLegacy&&data.panel?.disabledPlugins)data.panel.disabledPlugins[name]=oldLegacy
   const current=getPlugins()?.[name]
   if(current){try{if(hadFlag)current.disabled=oldFlag;else delete current.disabled}catch{}}
   throw error
  }
 })
 writes.set(db,task)
 return task.finally(()=>{if(writes.get(db)===task)writes.delete(db)})
}

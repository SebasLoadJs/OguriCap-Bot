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
 else delete data.disabledPlugins[name]
 if(data.panel?.disabledPlugins)delete data.panel.disabledPlugins[name]
 try{plugins[name].disabled=disabled}catch{}
 // Enabling an intrinsically disabled or immutable export must survive restart.
 if(!disabled&&plugins[name]?.disabled===true)data.disabledPlugins[name]={disabled:false}
 return pluginState(data,name,plugins[name])
}

import { readdir, lstat } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
export const isPluginFilename=name=>typeof name==='string'&&/^[^/\\]+\.js$/.test(name)&&!name.startsWith('.')
export function createPluginRegistry({directory,getPlugins,publish,onError=()=>{},load=url=>import(url)}){
 let generation=0,tail=Promise.resolve()
 const pending=new Map()
 const commit=(name,plugin)=>{
  const next={...getPlugins()}
  if(plugin==null)delete next[name];else next[name]=plugin
  publish(Object.fromEntries(Object.entries(next).sort(([a],[b])=>a.localeCompare(b))))
 }
 async function refresh(name,initial=false){
  const path=join(directory,name)
  try{
   const info=await lstat(path)
   if(!info.isFile()||info.isSymbolicLink()){commit(name,null);return false}
  }catch(e){
   if(e.code==='ENOENT'){commit(name,null);return true}
   onError(name,e);return false
  }
  try{
   const url=pathToFileURL(path).href
   const namespace=await load(initial?url:url+'?revision='+ ++generation)
   const plugin=namespace.default??namespace
   if(!plugin||(typeof plugin!=='function'&&typeof plugin!=='object'))throw Error('Invalid plugin export')
   commit(name,plugin);return true
  }catch(e){onError(name,e);return false}
 }
 function reload(name){
  if(!isPluginFilename(name))return Promise.resolve(false)
  if(pending.has(name)){const job=pending.get(name);job.dirty=true;return job.promise}
  const job={dirty:false,promise:null}
  job.promise=tail.then(async()=>{
   let result
   do{job.dirty=false;result=await refresh(name)}while(job.dirty)
   return result
  }).finally(()=>pending.delete(name))
  pending.set(name,job)
  tail=job.promise.catch(()=>{})
  return job.promise
 }
 return {reload,async initialize(){
  const names=(await readdir(directory)).filter(isPluginFilename).sort((a,b)=>a.localeCompare(b))
  const results=[]
  for(const name of names)results.push(await refresh(name,true))
  return {discovered:names.length,loaded:Object.keys(getPlugins()).length,failed:results.filter(x=>!x).length}
 }}
}

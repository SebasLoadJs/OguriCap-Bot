import { mkdir,readFile,writeFile,rename,rm,readdir,stat } from 'node:fs/promises'
import { join,resolve } from 'node:path'
import { createHash,randomUUID } from 'node:crypto'
import { isWebpBuffer } from './sticker-validation.js'

export const LIBRARY_LIMITS=Object.freeze({stickers:20,collections:5,bytes:6*1024*1024,globalBytes:256*1024*1024,owners:512,stickerBytes:1000000})
const hash=value=>createHash('sha256').update(value).digest('hex')
const jid=value=>{
 const match=String(value||'').match(/^(\d+)(?::\d+)?@(s\.whatsapp\.net|lid)$/)
 if(!match)throw new Error('invalid_identity')
 return match[1]+'@'+match[2]
}
export function libraryIdentity(bot,sender){return hash(jid(bot)+'\0'+jid(sender))}
const title=value=>{
 const s=String(value||'').normalize('NFKC').trim()
 if(!s||s.length>40||/[\u0000-\u001f\u007f]/.test(s))throw Error('invalid_name')
 return s
}
const key=value=>title(value).toLowerCase()
const metadata=({data,...entry})=>entry
const empty=()=>({version:1,collections:['Favoritos'],stickers:[]})
const validateState=state=>{
 if(state?.version!==1||!Array.isArray(state.collections)||!Array.isArray(state.stickers)||state.collections.length>LIBRARY_LIMITS.collections||state.stickers.length>LIBRARY_LIMITS.stickers)throw Error('corrupt_library')
 return state
}

// One serialized writer per process, atomic replacement on the persistent storage volume.
export class StickerLibrary{
 constructor(root=resolve('storage','sticker-library')){
  this.root=root
  this.tail=Promise.resolve()
 }
 async read(owner){
  if(!/^[a-f0-9]{64}$/.test(owner))throw Error('invalid_identity')
  const file=join(this.root,owner+'.json')
  try{
   const info=await stat(file)
   if(info.size>10*1024*1024)throw Error('corrupt_library')
   return validateState(JSON.parse(await readFile(file,'utf8')))
  }catch(error){if(error.code==='ENOENT')return empty();throw error}
 }
 transact(owner,operation){
  const current=this.tail.then(async()=>{
   const state=await this.read(owner)
   const result=operation(state)
   if(result.changed)await this.write(owner,state)
   return result.value
  })
  this.tail=current.catch(()=>{})
  return current
 }
 async write(owner,state){
  await mkdir(this.root,{recursive:true,mode:0o700})
  const file=join(this.root,owner+'.json'),temp=join(this.root,'.'+randomUUID()+'.tmp')
  const payload=JSON.stringify(state)
  const files=(await readdir(this.root)).filter(name=>/^[a-f0-9]{64}\.json$/.test(name))
  let total=Buffer.byteLength(payload)
  if(files.length>=LIBRARY_LIMITS.owners&&!files.includes(owner+'.json'))throw Error('storage_full')
  for(const name of files){
   if(name===owner+'.json')continue
   total+=(await stat(join(this.root,name))).size
   if(total>LIBRARY_LIMITS.globalBytes)throw Error('storage_full')
  }
  try{
   await writeFile(temp,payload,{mode:0o600,flag:'wx'})
   await rename(temp,file)
  }finally{await rm(temp,{force:true})}
 }
 async list(owner,collection){
  const state=await this.read(owner)
  const filter=collection?key(collection):null
  if(filter&&!state.collections.some(c=>key(c)===filter))throw Error('collection_missing')
  return {collections:[...state.collections],stickers:state.stickers.filter(s=>!filter||key(s.collection)===filter).map(metadata),
   bytes:state.stickers.reduce((sum,s)=>sum+s.bytes,0),total:state.stickers.length}
 }
 createCollection(owner,name){
  const label=title(name)
  return this.transact(owner,state=>{
   if(state.collections.some(c=>key(c)===key(label)))throw Error('collection_exists')
   if(state.collections.length>=LIBRARY_LIMITS.collections)throw Error('collection_limit')
   state.collections.push(label)
   return {changed:true,value:label}
  })
 }
 save(owner,buffer,name,collection='Favoritos'){
  if(!isWebpBuffer(buffer)||buffer.length>LIBRARY_LIMITS.stickerBytes)throw Error('invalid_sticker')
  const label=title(name||'Sticker'),digest=hash(buffer)
  return this.transact(owner,state=>{
   const target=state.collections.find(c=>key(c)===key(collection))
   if(!target)throw Error('collection_missing')
   const existing=state.stickers.find(s=>s.digest===digest&&key(s.collection)===key(target))
   if(existing)return {changed:false,value:{...metadata(existing),duplicate:true}}
   if(state.stickers.length>=LIBRARY_LIMITS.stickers||state.stickers.reduce((sum,s)=>sum+s.bytes,0)+buffer.length>LIBRARY_LIMITS.bytes)throw Error('sticker_limit')
   const entry={id:randomUUID().replace(/-/g,'').slice(0,12),name:label,collection:target,digest,bytes:buffer.length,createdAt:new Date().toISOString(),data:buffer.toString('base64')}
   state.stickers.push(entry)
   return {changed:true,value:metadata(entry)}
  })
 }
 async get(owner,id){
  const state=await this.read(owner)
  const entry=state.stickers.find(s=>s.id===String(id))
  if(!entry)throw Error('sticker_missing')
  const buffer=Buffer.from(entry.data,'base64')
  if(!isWebpBuffer(buffer)||buffer.length!==entry.bytes||hash(buffer)!==entry.digest)throw Error('corrupt_library')
  return buffer
 }
 remove(owner,id){
  return this.transact(owner,state=>{
   const index=state.stickers.findIndex(s=>s.id===String(id))
   if(index<0)throw Error('sticker_missing')
   const [entry]=state.stickers.splice(index,1)
   return {changed:true,value:metadata(entry)}
  })
 }
}
export const stickerLibrary=new StickerLibrary()

import { readStickerPack } from './sticker-pack-import.js'
import AdmZip from 'adm-zip'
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
const searchKey=value=>String(value||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()
const defaultCollection=key('Favoritos')
function verifiedBuffer(entry){
 const buffer=Buffer.from(entry.data,'base64')
 if(!isWebpBuffer(buffer)||buffer.length!==entry.bytes||buffer.length>LIBRARY_LIMITS.stickerBytes||hash(buffer)!==entry.digest)throw Error('corrupt_library')
 return buffer
}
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
  return verifiedBuffer(entry)
 }
 async search(owner,query){
  const term=searchKey(title(query))
  const data=await this.list(owner)
  return data.stickers.filter(s=>searchKey(s.name).includes(term)||searchKey(s.collection).includes(term))
 }
 renameSticker(owner,id,name){
  const label=title(name)
  return this.transact(owner,state=>{
   const entry=state.stickers.find(s=>s.id===String(id))
   if(!entry)throw Error('sticker_missing')
   entry.name=label
   return {changed:true,value:metadata(entry)}
  })
 }
 moveSticker(owner,id,collection){
  const label=key(collection)
  return this.transact(owner,state=>{
   const entry=state.stickers.find(s=>s.id===String(id))
   if(!entry)throw Error('sticker_missing')
   const target=state.collections.find(c=>key(c)===label)
   if(!target)throw Error('collection_missing')
   if(key(entry.collection)===label)return {changed:false,value:metadata(entry)}
   if(state.stickers.some(s=>s.id!==entry.id&&s.digest===entry.digest&&key(s.collection)===label))throw Error('sticker_duplicate')
   entry.collection=target
   return {changed:true,value:metadata(entry)}
  })
 }
 renameCollection(owner,oldName,newName){
  const oldKey=key(oldName),label=title(newName),newKey=key(label)
  if(oldKey===defaultCollection)throw Error('default_collection')
  return this.transact(owner,state=>{
   const index=state.collections.findIndex(c=>key(c)===oldKey)
   if(index<0)throw Error('collection_missing')
   if(state.collections.some((c,i)=>i!==index&&key(c)===newKey))throw Error('collection_exists')
   state.collections[index]=label
   for(const entry of state.stickers)if(key(entry.collection)===oldKey)entry.collection=label
   return {changed:true,value:label}
  })
 }
 removeCollection(owner,name){
  const label=key(name)
  if(label===defaultCollection)throw Error('default_collection')
  return this.transact(owner,state=>{
   const index=state.collections.findIndex(c=>key(c)===label)
   if(index<0)throw Error('collection_missing')
   if(state.stickers.some(s=>key(s.collection)===label))throw Error('collection_not_empty')
   const [removed]=state.collections.splice(index,1)
   return {changed:true,value:removed}
  })
 }
 async importCollection(owner,archive,requestedName){
  if(!/^[a-f0-9]{64}$/.test(owner))throw Error('invalid_identity')
  const pack=await readStickerPack(archive)
  const label=title(requestedName||pack.name)
  const prepared=pack.stickers.map(s=>({...s,name:title(s.name)}))
  return this.transact(owner,state=>{
   const existing=state.collections.find(c=>key(c)===key(label))
   if(!existing&&state.collections.length>=LIBRARY_LIMITS.collections)throw Error('collection_limit')
   const target=existing||label
   const known=new Set(state.stickers.filter(s=>key(s.collection)===key(target)).map(s=>s.digest))
   const additions=[]
   for(const s of prepared){
    if(known.has(s.digest))continue
    known.add(s.digest)
    additions.push({id:randomUUID().replace(/-/g,'').slice(0,12),name:s.name,collection:target,digest:s.digest,bytes:s.bytes,createdAt:new Date().toISOString(),data:s.buffer.toString('base64')})
   }
   if(state.stickers.length+additions.length>LIBRARY_LIMITS.stickers||[...state.stickers,...additions].reduce((sum,s)=>sum+s.bytes,0)>LIBRARY_LIMITS.bytes)throw Error('sticker_limit')
   if(!existing)state.collections.push(target)
   state.stickers.push(...additions)
   return {changed:!existing||additions.length>0,value:{name:target,imported:additions.length,duplicates:prepared.length-additions.length}}
  })
 }
 async exportCollection(owner,name){
  const state=await this.read(owner)
  const label=state.collections.find(c=>key(c)===key(name))
  if(!label)throw Error('collection_missing')
  const entries=state.stickers.filter(s=>key(s.collection)===key(label))
  if(!entries.length)throw Error('collection_empty')
  const zip=new AdmZip()
  const files=entries.map((entry,i)=>{
   const filename=String(i+1).padStart(2,'0')+'.webp'
   zip.addFile(filename,verifiedBuffer(entry))
   return {file:filename,name:entry.name,sha256:entry.digest,bytes:entry.bytes}
  })
  // No sender JID, owner hash, internal IDs or filesystem paths in the exported manifest.
  zip.addFile('manifest.json',Buffer.from(JSON.stringify({format:'oguricap-sticker-collection',version:1,name:label,stickers:files},null,2)))
  const buffer=zip.toBuffer()
  if(buffer.length>LIBRARY_LIMITS.bytes+128*1024)throw Error('storage_full')
  return {buffer,name:label,count:entries.length}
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

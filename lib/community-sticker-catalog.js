import {mkdir,readdir,readFile,writeFile,rename,rm,stat} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {randomUUID,createHash} from 'node:crypto'
import {readStickerPack,PACK_LIMITS} from './sticker-pack-import.js'

export const CATALOG_LIMITS=Object.freeze({packs:64,perOwner:2,bytes:64*1024*1024,results:10})
const sha=buffer=>createHash('sha256').update(buffer).digest('hex')
const idPattern=/^[a-f0-9]{16}$/
const identityPattern=/^[a-f0-9]{64}$/
const assertIdentity=value=>{if(!identityPattern.test(String(value)))throw Error('invalid_identity')}
const searchable=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()
const clean=value=>String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,40)
const publicRecord=({id,name,count,bytes,status,createdAt})=>({id,name,count,bytes,status,createdAt})

// Separate public snapshots from personal libraries. Metadata is small and searchable;
// archive bytes are read only for moderation, download or import.
export class CommunityStickerCatalog{
 constructor(root=resolve('storage','sticker-catalog')){
  this.root=root
  this.tail=Promise.resolve()
 }
 queue(operation){
  const next=this.tail.then(operation)
  this.tail=next.catch(()=>{})
  return next
 }
 async records(){
  let names
  try{names=await readdir(this.root,{withFileTypes:true})}catch(error){if(error.code==='ENOENT')return [];throw error}
  const records=[]
  for(const entry of names){
   if(!entry.isDirectory()||!idPattern.test(entry.name))continue
   const file=join(this.root,entry.name,'meta.json')
   const info=await stat(file)
   if(info.size>8192)throw Error('corrupt_catalog')
   const m=JSON.parse(await readFile(file,'utf8'))
   if(m.id!==entry.name||!identityPattern.test(m.scope)||!identityPattern.test(m.owner)||
      !['pending','approved'].includes(m.status)||typeof m.name!=='string'||
      !Number.isSafeInteger(m.bytes)||m.bytes<=0||m.bytes>PACK_LIMITS.archive||
      !Number.isSafeInteger(m.count)||m.count<1||m.count>20||!identityPattern.test(m.digest))throw Error('corrupt_catalog')
   records.push(m)
  }
  return records
 }
 async publish(scope,owner,archive){
  assertIdentity(scope);assertIdentity(owner)
  const pack=await readStickerPack(archive)
  const name=clean(pack.name)
  if(!name)throw Error('invalid_name')
  const digest=sha(archive)
  return this.queue(async()=>{
   const records=await this.records()
   if(records.some(m=>m.scope===scope&&m.owner===owner&&m.digest===digest))throw Error('already_published')
   if(records.filter(m=>m.scope===scope&&m.owner===owner).length>=CATALOG_LIMITS.perOwner)throw Error('publication_limit')
   if(records.length>=CATALOG_LIMITS.packs||records.reduce((s,m)=>s+m.bytes,0)+archive.length>CATALOG_LIMITS.bytes)throw Error('catalog_full')
   await mkdir(this.root,{recursive:true,mode:0o700})
   const id=randomUUID().replace(/-/g,'').slice(0,16),temp=join(this.root,'.'+randomUUID()+'.tmp')
   const record={id,scope,owner,name,count:pack.stickers.length,bytes:archive.length,digest,status:'pending',createdAt:new Date().toISOString()}
   await mkdir(temp,{mode:0o700})
   try{
    await writeFile(join(temp,'pack.zip'),archive,{flag:'wx',mode:0o600})
    await writeFile(join(temp,'meta.json'),JSON.stringify(record),{flag:'wx',mode:0o600})
    await rename(temp,join(this.root,id))
   }finally{await rm(temp,{recursive:true,force:true})}
   return publicRecord(record)
  })
 }
 list(scope,query='',{owner,moderator=false}={}){
  assertIdentity(scope)
  if(owner!==undefined)assertIdentity(owner)
  const term=searchable(query).slice(0,40)
  return this.queue(async()=>{
   const results=(await this.records()).filter(m=>m.scope===scope&&
    (moderator?m.status==='pending':owner?m.owner===owner:m.status==='approved')&&
    (!term||searchable(m.name).includes(term)))
    .sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)))
   return {total:results.length,items:results.slice(0,CATALOG_LIMITS.results).map(publicRecord)}
  })
 }
 get(scope,id,{moderator=false}={}){
  assertIdentity(scope)
  return this.queue(async()=>{
   const m=(await this.records()).find(x=>x.scope===scope&&x.id===id&&(moderator||x.status==='approved'))
   if(!m)throw Error('pack_missing')
   const file=join(this.root,m.id,'pack.zip'),info=await stat(file)
   if(info.size!==m.bytes)throw Error('corrupt_catalog')
   const buffer=await readFile(file)
   if(sha(buffer)!==m.digest)throw Error('corrupt_catalog')
   return {...publicRecord(m),buffer}
  })
 }
 approve(scope,id,moderator){
  assertIdentity(scope)
  if(moderator!==true)throw Error('forbidden')
  return this.queue(async()=>{
   const m=(await this.records()).find(x=>x.scope===scope&&x.id===id&&x.status==='pending')
   if(!m)throw Error('pack_missing')
   const dir=join(this.root,m.id),tmp=join(dir,'.'+randomUUID()+'.tmp')
   const buffer=await readFile(join(dir,'pack.zip'))
   if(buffer.length!==m.bytes||sha(buffer)!==m.digest)throw Error('corrupt_catalog')
   await readStickerPack(buffer)
   m.status='approved'
   try{
    await writeFile(tmp,JSON.stringify(m),{flag:'wx',mode:0o600})
    await rename(tmp,join(dir,'meta.json'))
   }finally{await rm(tmp,{force:true})}
   return publicRecord(m)
  })
 }
 remove(scope,id,{owner,moderator=false}={}){
  assertIdentity(scope)
  if(!moderator)assertIdentity(owner)
  return this.queue(async()=>{
   const m=(await this.records()).find(x=>x.scope===scope&&x.id===id&&(moderator||x.owner===owner))
   if(!m)throw Error('pack_missing')
   await rm(join(this.root,m.id),{recursive:true,force:false})
   return publicRecord(m)
  })
 }
}
export const stickerCatalog=new CommunityStickerCatalog()

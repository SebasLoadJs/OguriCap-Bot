import { inflateRaw } from 'node:zlib'
import { promisify } from 'node:util'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { isWebpBuffer } from './sticker-validation.js'

const inflate=promisify(inflateRaw)
export const PACK_LIMITS=Object.freeze({archive:6*1024*1024+128*1024,total:6*1024*1024,entry:1000000,manifest:32*1024,entries:21})
const invalid=()=>Error('invalid_pack')
const hash=buffer=>createHash('sha256').update(buffer).digest('hex')

// Narrow ZIP reader: only the regular, flat, unencrypted entries emitted by our exporter.
// No archive is extracted to disk; output is bounded even if size fields are forged.
export async function readStickerPack(buffer){
 if(!Buffer.isBuffer(buffer)||buffer.length<22||buffer.length>PACK_LIMITS.archive)throw invalid()
 const end=buffer.length-22
 if(buffer.readUInt32LE(end)!==0x06054b50||buffer.readUInt16LE(end+4)||buffer.readUInt16LE(end+6)||buffer.readUInt16LE(end+20))throw invalid()
 const count=buffer.readUInt16LE(end+10),size=buffer.readUInt32LE(end+12),start=buffer.readUInt32LE(end+16)
 if(count<2||count>PACK_LIMITS.entries||buffer.readUInt16LE(end+8)!==count||start+size!==end)throw invalid()
 const entries=new Map(),ranges=[]
 let offset=start,total=0
 for(let i=0;i<count;i++){
  if(offset+46>end||buffer.readUInt32LE(offset)!==0x02014b50)throw invalid()
  const flags=buffer.readUInt16LE(offset+8),method=buffer.readUInt16LE(offset+10)
  const compressed=buffer.readUInt32LE(offset+20),uncompressed=buffer.readUInt32LE(offset+24)
  const n=buffer.readUInt16LE(offset+28),extra=buffer.readUInt16LE(offset+30),comment=buffer.readUInt16LE(offset+32)
  const local=buffer.readUInt32LE(offset+42),next=offset+46+n+extra+comment
  if(next>end||flags&~0x800||![0,8].includes(method)||buffer.readUInt16LE(offset+34)||!n||n>20)throw invalid()
  const name=buffer.toString('ascii',offset+46,offset+46+n)
  if(!/^(manifest\.json|(?:0[1-9]|1[0-9]|20)\.webp)$/.test(name)||entries.has(name))throw invalid()
  const limit=name==='manifest.json'?PACK_LIMITS.manifest:PACK_LIMITS.entry
  if(!uncompressed||uncompressed>limit||!compressed||compressed>PACK_LIMITS.archive)throw invalid()
  total+=uncompressed
  if(total>PACK_LIMITS.total+PACK_LIMITS.manifest)throw invalid()
  if(local+30>start||buffer.readUInt32LE(local)!==0x04034b50||
     buffer.readUInt16LE(local+6)!==flags||buffer.readUInt16LE(local+8)!==method||
     buffer.readUInt32LE(local+18)!==compressed||buffer.readUInt32LE(local+22)!==uncompressed)throw invalid()
  const ln=buffer.readUInt16LE(local+26),le=buffer.readUInt16LE(local+28),data=local+30+ln+le
  if(ln!==n||data+compressed>start||!buffer.subarray(local+30,local+30+ln).equals(buffer.subarray(offset+46,offset+46+n)))throw invalid()
  if(ranges.some(([a,b])=>local<b&&data+compressed>a))throw invalid()
  ranges.push([local,data+compressed])
  entries.set(name,{method,uncompressed,compressed:buffer.subarray(data,data+compressed)})
  offset=next
 }
 if(offset!==end||!entries.has('manifest.json'))throw invalid()
 const unpack=async entry=>{
  if(!entry)throw invalid()
  let output
  try{output=entry.method===0?entry.compressed:await inflate(entry.compressed,{maxOutputLength:entry.uncompressed})}catch{throw invalid()}
  if(output.length!==entry.uncompressed)throw invalid()
  return output
 }
 let manifest
 try{manifest=JSON.parse((await unpack(entries.get('manifest.json'))).toString('utf8'))}catch{throw invalid()}
 if(manifest?.format!=='oguricap-sticker-collection'||manifest.version!==1||typeof manifest.name!=='string'||!Array.isArray(manifest.stickers)||manifest.stickers.length!==count-1)throw invalid()
 const used=new Set(),stickers=[]
 let bytes=0
 for(const item of manifest.stickers){
  if(!item||typeof item.name!=='string'||!/^\d{2}\.webp$/.test(item.file)||used.has(item.file)||!Number.isSafeInteger(item.bytes)||!/^[a-f0-9]{64}$/.test(item.sha256))throw invalid()
  used.add(item.file)
  const content=await unpack(entries.get(item.file))
  bytes+=content.length
  if(bytes>PACK_LIMITS.total||content.length!==item.bytes||hash(content)!==item.sha256||!isWebpBuffer(content))throw invalid()
  try{
   const m=await sharp(content,{animated:true,limitInputPixels:16000000}).metadata()
   if(m.format!=='webp'||!m.width||m.width>512||!(m.pageHeight||m.height)||(m.pageHeight||m.height)>512||
      (m.pages||1)>180||(m.delay||[]).reduce((sum,n)=>sum+n,0)>15000)throw invalid()
  }catch{throw invalid()}
  stickers.push({name:item.name,buffer:content,digest:item.sha256,bytes:item.bytes})
 }
 return {name:manifest.name,stickers}
}

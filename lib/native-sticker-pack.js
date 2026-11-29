import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { isWebpBuffer } from './sticker-validation.js'

const hash=buffer=>createHash('sha256').update(buffer).digest('hex')
const label=(value,max)=>{
 const text=String(value??'').normalize('NFKC').trim()
 if(!text||text.length>max||/[\u0000-\u001f\u007f]/.test(text))throw Error('invalid_pack_metadata')
 return text
}
export const NATIVE_PACK_LIMITS=Object.freeze({entries:20,bytes:6*1024*1024,stickerBytes:1000000})

// Local preparation only: this is not a WhatsApp media upload or a relay-ready message.
export async function prepareNativeStickerPack({name,publisher,description='',stickers}){
 const title=label(name,40),author=label(publisher,40)
 const detail=String(description).trim()
 if(detail.length>200||/[\u0000-\u001f\u007f]/.test(detail)||!Array.isArray(stickers)||!stickers.length||stickers.length>NATIVE_PACK_LIMITS.entries)throw Error('invalid_pack_metadata')
 let total=0
 const prepared=[],seen=new Set()
 for(const sticker of stickers){
  const buffer=sticker?.buffer
  if(!isWebpBuffer(buffer)||buffer.length>NATIVE_PACK_LIMITS.stickerBytes)throw Error('invalid_sticker')
  total+=buffer.length
  if(total>NATIVE_PACK_LIMITS.bytes)throw Error('pack_too_large')
  const digest=hash(buffer)
  if(seen.has(digest))throw Error('duplicate_sticker')
  seen.add(digest)
  const image=await sharp(buffer,{animated:true,limitInputPixels:16000000}).metadata()
  if(image.format!=='webp'||!image.width||image.width>512||!(image.pageHeight||image.height)||(image.pageHeight||image.height)>512||(image.pages||1)>180||(image.delay||[]).reduce((sum,n)=>sum+n,0)>15000)throw Error('invalid_sticker')
  prepared.push({fileName:String(prepared.length+1).padStart(2,'0')+'.webp',isAnimated:(image.pages||1)>1,emojis:[],accessibilityLabel:label(sticker.name||'Sticker',40),mimetype:'image/webp',digest,buffer})
 }
 const stickerPackId=hash(Buffer.from(JSON.stringify([title,author,detail,prepared.map(s=>[s.digest,s.accessibilityLabel])])))
 return {
  metadata:{stickerPackId,name:title,publisher:author,packDescription:detail,stickers:prepared.map(({digest,buffer,...metadata})=>metadata)},
  files:prepared.map(({fileName,digest,buffer})=>({fileName,digest,buffer})),
  totalBytes:total,
  transportReady:false,
  liveDeliveryVerified:false
 }
}

export function probeStickerPackCodec(proto){
 try{
  const message=proto.Message
  const sample={stickerPackMessage:{stickerPackId:'oguri-probe',name:'Probe',publisher:'OguriCap',
   stickers:[{fileName:'01.webp',isAnimated:true,emojis:['✨'],mimetype:'image/webp'}]}}
  const result=message.decode(message.encode(message.fromObject(sample)).finish()).stickerPackMessage
  return result?.stickerPackId==='oguri-probe'&&result.publisher==='OguriCap'&&result.stickers?.length===1&&
   result.stickers[0].fileName==='01.webp'&&result.stickers[0].isAnimated===true&&result.stickers[0].emojis?.[0]==='✨'&&result.stickers[0].mimetype==='image/webp'
 }catch{return false}
}

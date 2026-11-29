import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp,writeFile,readFile,rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { fileTypeFromBuffer } from 'file-type'
import sharp from 'sharp'
import webp from 'node-webpmux'
import { isWebpBuffer } from './sticker-validation.js'

const run=promisify(execFile)
export const STICKER_LIMITS=Object.freeze({inputBytes:25*1024*1024,outputBytes:1000000,seconds:15,pixels:16000000,concurrent:4})
let processing=0
const accepted=new Set(['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime','video/x-matroska'])
const staticImages=new Set(['image/jpeg','image/png','image/avif'])
const safeMetadata=value=>String(value??'').slice(0,128)
function checkOutput(buffer) {
 if(!isWebpBuffer(buffer)||buffer.length>STICKER_LIMITS.outputBytes)throw Error('Invalid or oversized WebP output')
 return buffer
}

async function convertMedia(buffer,{ffmpeg=process.env.FFMPEG_PATH||'ffmpeg'}={}){
 if(!Buffer.isBuffer(buffer)||!buffer.length||buffer.length>STICKER_LIMITS.inputBytes)throw Error('Invalid sticker source')
 const type=await fileTypeFromBuffer(buffer)
 if(!type||!accepted.has(type.mime))throw Error('Unsupported sticker source')
 if(type.mime==='image/webp'){
  const meta=await sharp(buffer,{animated:true,limitInputPixels:STICKER_LIMITS.pixels}).metadata()
  const duration=(meta.delay||[]).reduce((total,ms)=>total+ms,0)
  if(duration>STICKER_LIMITS.seconds*1000)throw Error('Sticker animation too long')
  if(meta.width<=512&&(meta.pageHeight||meta.height)<=512&&buffer.length<=STICKER_LIMITS.outputBytes-4096)return checkOutput(buffer)
  if((meta.pages||1)>1)throw Error('Animated WebP exceeds sticker limits')
 }
 if(staticImages.has(type.mime)||type.mime==='image/webp'){
  const result=await sharp(buffer,{limitInputPixels:STICKER_LIMITS.pixels})
    .rotate().resize(512,512,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}})
    .webp({quality:75,alphaQuality:80}).timeout({seconds:15}).toBuffer()
  return checkOutput(result)
 }
 const dir=await mkdtemp(join(tmpdir(),'oguri-sticker-'))
 const input=join(dir,'input.'+type.ext),output=join(dir,'output.webp')
 try{
  await writeFile(input,buffer)
  for(const quality of [65,35]){
   await run(ffmpeg,['-hide_banner','-loglevel','error','-nostdin','-protocol_whitelist','file,pipe',
     '-i',input,'-map','0:v:0','-an','-t',String(STICKER_LIMITS.seconds),'-threads','2',
     '-vf','fps=12,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=white@0.0',
     '-c:v','libwebp','-quality',String(quality),'-loop','0','-y',output],
     {timeout:30000,maxBuffer:1024*1024})
   const result=await readFile(output)
   if(isWebpBuffer(result)&&result.length<=STICKER_LIMITS.outputBytes-4096)return result
  }
  throw Error('Sticker exceeds output limit')
 }finally{await rm(dir,{recursive:true,force:true})}
}

// Legacy signature kept; untrusted network URLs are no longer downloaded here.
export async function sticker6(img,url,options={}){
 if(url)throw Error('Sticker source must be an uploaded image or video')
 if(processing>=STICKER_LIMITS.concurrent)throw Error('Sticker engine busy')
 processing++
 try{return await convertMedia(img,options)}finally{processing--}
}

export async function addExif(buffer,packname,author,categories=[''],extra={}){
 checkOutput(buffer)
 const img=new webp.Image()
 const json={
  'sticker-pack-id':safeMetadata(extra?.['sticker-pack-id']||randomUUID()),
  'sticker-pack-name':safeMetadata(packname),
  'sticker-pack-publisher':safeMetadata(author),
  emojis:Array.isArray(categories)?categories.slice(0,8).map(value=>String(value).slice(0,32)):[]
 }
 const header=Buffer.from([0x49,0x49,0x2a,0,8,0,0,0,1,0,0x41,0x57,7,0,0,0,0,0,0x16,0,0,0])
 const metadata=Buffer.from(JSON.stringify(json),'utf8')
 const exif=Buffer.concat([header,metadata])
 exif.writeUIntLE(metadata.length,14,4)
 await img.load(buffer)
 img.exif=exif
 return checkOutput(await img.save(null))
}

export async function sticker(img,url,...args){
 const result=await sticker6(img,url)
 return addExif(result,...args)
}
export const support={ffmpeg:true,ffprobe:true,ffmpegWebp:true,convert:true,magick:false,gm:false,find:false}

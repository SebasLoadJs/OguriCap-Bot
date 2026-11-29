import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import webp from 'node-webpmux'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { sticker,sticker6,addExif,STICKER_LIMITS } from '../lib/sticker.js'
import { isWebpBuffer } from '../lib/sticker-validation.js'
const exec=promisify(execFile)
test('static sticker conversion produces a 512px WebP with bounded EXIF',async()=>{
 const png=await sharp({create:{width:80,height:60,channels:4,background:'#ff0000'}}).png().toBuffer()
 const result=await sticker(png,false,'OguriCap','Studio',['✨'])
 assert.ok(isWebpBuffer(result));assert.ok(result.length<=STICKER_LIMITS.outputBytes)
 const meta=await sharp(result).metadata()
 assert.equal(meta.width,512);assert.equal(meta.height,512)
 const image=new webp.Image();await image.load(result)
 const data=JSON.parse(image.exif.subarray(22).toString('utf8'))
 assert.equal(data['sticker-pack-name'],'OguriCap')
 assert.equal(data['sticker-pack-publisher'],'Studio')
 const rebranded=await addExif(result,'New','Author')
 assert.ok(isWebpBuffer(rebranded))
})
test('rejects remote URLs, invalid source and oversized input',async()=>{
 await assert.rejects(sticker6(false,'https://example.com/image.png'),/uploaded/)
 await assert.rejects(sticker6(Buffer.from('not media')),/Unsupported/)
 await assert.rejects(sticker6(Buffer.alloc(STICKER_LIMITS.inputBytes+1)),/Invalid/)
})
test('animated video becomes a bounded WebP sticker',async t=>{
 try{await exec('ffmpeg',['-version'])}catch{if(process.env.CI)assert.fail('FFmpeg required');t.skip('FFmpeg not installed');return}
 const {stdout}=await exec('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=size=96x64:rate=12','-t','0.6','-c:v','libx264','-f','matroska','pipe:1'],{encoding:'buffer',maxBuffer:2*1024*1024,timeout:30000})
 const result=await sticker(stdout,false,'Test','Studio')
 assert.ok(isWebpBuffer(result));assert.ok(result.length<=STICKER_LIMITS.outputBytes)
 const meta=await sharp(result,{animated:true}).metadata()
 assert.ok(meta.pages>1)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { proto } from 'baileys'
import { prepareNativeStickerPack,probeStickerPackCodec } from '../lib/native-sticker-pack.js'

const image=async color=>sharp({create:{width:64,height:64,channels:4,background:color}}).webp().toBuffer()
test('native pack metadata and files are prepared deterministically without transport claims',async()=>{
 const input={name:'Anime',publisher:'OguriCap',stickers:[{name:'Red',buffer:await image('red')},{name:'Blue',buffer:await image('blue')}]}
 const result=await prepareNativeStickerPack(input)
 assert.equal(result.transportReady,false)
 assert.equal(result.liveDeliveryVerified,false)
 assert.equal(result.metadata.stickers.length,2)
 assert.equal(result.metadata.stickers[0].fileName,'01.webp')
 assert.equal(result.metadata.stickers[0].isAnimated,false)
 assert.equal(result.metadata.stickers[0].mimetype,'image/webp')
 assert.equal(result.metadata.stickerPackId,(await prepareNativeStickerPack(input)).metadata.stickerPackId)
 assert.deepEqual(result.files[0].buffer,input.stickers[0].buffer)
})
test('reject duplicates, invalid media and metadata',async()=>{
 const buffer=await image('red')
 const input={name:'Anime',publisher:'OguriCap',stickers:[{name:'A',buffer}]}
 await assert.rejects(prepareNativeStickerPack({...input,stickers:[...input.stickers,...input.stickers]}),/duplicate/)
 await assert.rejects(prepareNativeStickerPack({...input,stickers:[{buffer:Buffer.from('x')}]}),/invalid_sticker/)
 await assert.rejects(prepareNativeStickerPack({...input,name:''}),/invalid_pack_metadata/)
})
test('pinned Baileys round trips nested sticker pack fields, not only wrapper',()=>{
 assert.equal(probeStickerPackCodec(proto),true)
 assert.equal(probeStickerPackCodec({Message:{fromObject:x=>x,encode:()=>({finish:()=>Buffer.alloc(0)}),decode:()=>({stickerPackMessage:{}})}}),false)
})

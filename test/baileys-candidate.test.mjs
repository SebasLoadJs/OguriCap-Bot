import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeBaileysModule,inspectExportContract} from '../src/adapters/whatsapp/module-contract.js'
import {supportsNativeSoundSticker} from '../lib/sound-sticker.js'
test('compatibility contract resolves CommonJS default and ESM named exports',()=>{
 const factory=()=>{},proto={}
 assert.equal(normalizeBaileysModule({default:{default:factory,proto}}).makeWASocket,factory)
 assert.equal(normalizeBaileysModule({default:{default:factory,proto}}).proto,proto)
 assert.equal(normalizeBaileysModule({default:factory,proto}).makeWASocket,factory)
 assert.ok(inspectExportContract({}).missing.includes('makeWASocket'))
})
test('sound sticker probe accepts current and alternate wrapper names only when nested audio survives',()=>{
 for(const field of ['soundStickerMessage','audioStickerMessage']){
  const codec={fromObject:x=>({[field]:x[field]}),encode:x=>({finish:()=>x}),decode:x=>x}
  assert.equal(supportsNativeSoundSticker({Message:codec}),true)
 }
 const codec={fromObject:x=>x,encode:x=>({finish:()=>x}),decode:()=>({soundStickerMessage:{message:{stickerMessage:{}}}})}
 assert.equal(supportsNativeSoundSticker({Message:codec}),false)
})

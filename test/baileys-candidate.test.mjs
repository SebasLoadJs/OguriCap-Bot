import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeBaileysModule,inspectExportContract} from '../src/adapters/whatsapp/module-contract.js'
import {supportsNativeSoundSticker} from '../lib/sound-sticker.js'
import store from '../lib/store.js'
test('compatibility contract resolves CommonJS default and ESM named exports',()=>{
 const factory=()=>{},proto={}
 assert.equal(normalizeBaileysModule({default:{default:factory,proto}}).makeWASocket,factory)
 assert.equal(normalizeBaileysModule({default:{default:factory,proto}}).proto,proto)
 assert.equal(normalizeBaileysModule({default:factory,proto}).makeWASocket,factory)
 assert.ok(inspectExportContract({}).missing.includes('makeWASocket'))
})
test('store binds cleanly via normalizeBaileysModule and current Baileys satisfies contract', async () => {
 assert.equal(typeof store.bind, 'function')
 assert.equal(typeof store.useSingleFileAuthState, 'function')
 const events = []
 const fakeConn = { ev: { on(name) { events.push(name) } } }
 store.bind(fakeConn)
 assert.deepEqual(fakeConn.chats, {})
 assert.ok(events.includes('chats.upsert'))
 const current = await import('baileys')
 assert.deepEqual(inspectExportContract(current).missing, [])
})
test('sound sticker probe accepts current and alternate wrapper names only when nested audio survives',()=>{
 for(const field of ['soundStickerMessage','audioStickerMessage']){
  const codec={fromObject:x=>({[field]:x[field]}),encode:x=>({finish:()=>x}),decode:x=>x}
  assert.equal(supportsNativeSoundSticker({Message:codec}),true)
 }
 const codec={fromObject:x=>x,encode:x=>({finish:()=>x}),decode:()=>({soundStickerMessage:{message:{stickerMessage:{}}}})}
 assert.equal(supportsNativeSoundSticker({Message:codec}),false)
})

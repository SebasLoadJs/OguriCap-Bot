import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp,rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { StickerLibrary,libraryIdentity,LIBRARY_LIMITS } from '../lib/sticker-library.js'
const alice=libraryIdentity('111@s.whatsapp.net','222@s.whatsapp.net'),bob=libraryIdentity('111@s.whatsapp.net','333@s.whatsapp.net')
async function setup(t){
 const dir=await mkdtemp(join(tmpdir(),'oguri-library-test-'))
 t.after(()=>rm(dir,{recursive:true,force:true}))
 const image=await sharp({create:{width:32,height:32,channels:4,background:'red'}}).webp().toBuffer()
 return {dir,image,library:new StickerLibrary(dir)}
}
test('library isolates owners and bot accounts',async t=>{
 const {library,image,dir}=await setup(t)
 const saved=await library.save(alice,image,'Test')
 assert.equal((await library.list(bob)).total,0)
 await assert.rejects(library.get(bob,saved.id),/sticker_missing/)
 await assert.rejects(library.remove(bob,saved.id),/sticker_missing/)
 assert.deepEqual(await new StickerLibrary(dir).get(alice,saved.id),image)
 assert.notEqual(alice,libraryIdentity('444@s.whatsapp.net','222@s.whatsapp.net'))
 assert.equal(alice,libraryIdentity('111:1@s.whatsapp.net','222:2@s.whatsapp.net'))
 assert.throws(()=>libraryIdentity('123@g.us','222@s.whatsapp.net'))
})
test('concurrent saves deduplicate and collections are case-insensitive',async t=>{
 const {library,image}=await setup(t)
 await library.createCollection(alice,'Anime')
 const results=await Promise.all(Array.from({length:5},()=>library.save(alice,image,'Cat','anime')))
 assert.equal(results.filter(x=>x.duplicate).length,4)
 assert.equal((await library.list(alice,'ANIME')).stickers.length,1)
 assert.equal((await library.list(alice)).stickers[0].data,undefined)
 await assert.rejects(library.createCollection(alice,'ANIME'),/collection_exists/)
 const removed=await library.remove(alice,results[0].id)
 assert.equal(removed.name,'Cat')
 assert.equal((await library.list(alice)).total,0)
})
test('library rejects unsafe identities, invalid media and excessive collections',async t=>{
 const {library,image}=await setup(t)
 await assert.rejects(library.read('../secret'),/invalid_identity/)
 assert.throws(()=>library.save(alice,Buffer.from('invalid'),'Test'),/invalid_sticker/)
 for(let i=1;i<LIBRARY_LIMITS.collections;i++)await library.createCollection(alice,'Collection '+i)
 await assert.rejects(library.createCollection(alice,'Another'),/collection_limit/)
 await assert.rejects(library.save(alice,image,'Test','Unknown'),/collection_missing/)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import sharp from 'sharp'
import {StickerLibrary,libraryIdentity} from '../lib/sticker-library.js'
import {CommunityStickerCatalog} from '../lib/community-sticker-catalog.js'
const bot='111@s.whatsapp.net',scope=libraryIdentity(bot,bot),alice=libraryIdentity(bot,'222@s.whatsapp.net'),bob=libraryIdentity(bot,'333@s.whatsapp.net')
async function setup(t){
 const root=await mkdtemp(join(tmpdir(),'oguri-catalog-'))
 t.after(()=>rm(root,{recursive:true,force:true}))
 const library=new StickerLibrary(join(root,'library')),catalog=new CommunityStickerCatalog(join(root,'catalog'))
 const image=await sharp({create:{width:32,height:32,channels:4,background:'red'}}).webp().toBuffer()
 await library.save(alice,image,'Cat')
 const pack=await library.exportCollection(alice,'Favoritos')
 return {root,library,catalog,pack}
}
test('publication is private until approval and isolated by bot',async t=>{
 const {catalog,pack,root}=await setup(t)
 const record=await catalog.publish(scope,alice,pack.buffer)
 assert.equal(record.status,'pending')
 assert.equal(record.owner,undefined)
 assert.equal((await catalog.list(scope)).total,0)
 await assert.rejects(catalog.get(scope,record.id),/pack_missing/)
 assert.equal((await catalog.list(scope,'',{moderator:true})).total,1)
 await assert.rejects(catalog.approve(scope,record.id,false),/forbidden/)
 await catalog.approve(scope,record.id,true)
 assert.equal((await catalog.list(scope,'favoritos')).total,1)
 const other=libraryIdentity('444@s.whatsapp.net','444@s.whatsapp.net')
 assert.equal((await catalog.list(other)).total,0)
 await assert.rejects(catalog.get(other,record.id),/pack_missing/)
 assert.deepEqual((await new CommunityStickerCatalog(join(root,'catalog')).get(scope,record.id)).buffer,pack.buffer)
})
test('owner cannot remove another publication, approved packs can be imported and revoked',async t=>{
 const {catalog,pack,library}=await setup(t)
 const record=await catalog.publish(scope,alice,pack.buffer)
 await assert.rejects(catalog.remove(scope,record.id,{owner:bob}),/pack_missing/)
 await catalog.approve(scope,record.id,true)
 const download=await catalog.get(scope,record.id)
 const result=await library.importCollection(bob,download.buffer,'Shared')
 assert.equal(result.imported,1)
 await catalog.remove(scope,record.id,{owner:alice})
 await assert.rejects(catalog.get(scope,record.id),/pack_missing/)
 assert.equal((await library.list(bob)).total,1)
})
test('duplicate concurrent publication and invalid archive are rejected',async t=>{
 const {catalog,pack}=await setup(t)
 const results=await Promise.allSettled([catalog.publish(scope,alice,pack.buffer),catalog.publish(scope,alice,pack.buffer)])
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
 assert.match(results.find(r=>r.status==='rejected').reason.message,/already_published/)
 await assert.rejects(catalog.publish(scope,bob,Buffer.from('invalid')),/invalid_pack/)
 assert.equal((await catalog.list(scope,'',{owner:alice})).total,1)
})

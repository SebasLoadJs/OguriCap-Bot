import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { safeFilename,resolveMediaPath,canAccessMedia,identifyMedia } from '../services/lib/media-security.js'
import { readJson } from '../services/middleware/core.js'
import { Readable } from 'node:stream'
test('file names reject path segments and control characters',()=>{
 for(const name of ['../x','a/b','a\\b','..','a\n.js','C:x'])assert.throws(()=>safeFilename(name))
 assert.equal(safeFilename('foto.png'),'foto.png')
})
test('canonical containment rejects symlink escapes',async()=>{
 const dir=await fs.mkdtemp(path.join(tmpdir(),'oguri-media-'))
 try{
  const root=path.join(dir,'media');await fs.mkdir(root)
  await fs.writeFile(path.join(root,'good'),'ok');await fs.writeFile(path.join(dir,'secret'),'secret')
  await fs.symlink(path.join(dir,'secret'),path.join(root,'link'))
  assert.equal(await resolveMediaPath(root,'good'),path.join(root,'good'))
  await assert.rejects(resolveMediaPath(root,'../secret'))
  await assert.rejects(resolveMediaPath(root,'link'))
 }finally{await fs.rm(dir,{recursive:true,force:true})}
})
test('owners and admins only; unknown ownership is admin-only',()=>{
 assert.equal(canAccessMedia({username:'a',rol:'usuario'},{uploadedBy:'a'}),true)
 assert.equal(canAccessMedia({username:'b',rol:'usuario'},{uploadedBy:'a'}),false)
 assert.equal(canAccessMedia({username:'b',rol:'usuario'},null),false)
 assert.equal(canAccessMedia({username:'root',rol:'admin'},null),true)
})
test('media checks actual magic bytes instead of supplied MIME',async()=>{
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aB9sAAAAASUVORK5CYII=','base64')
 assert.equal((await identifyMedia(png)).mime,'image/png')
 await assert.rejects(identifyMedia(Buffer.from('<svg onload="alert(1)"/>')))
 await assert.rejects(identifyMedia(Buffer.from('')))
})
test('JSON rejects malformed and oversized payloads',async()=>{
 await assert.rejects(readJson(Readable.from(['{broken'])),{code:'INVALID_JSON'})
 await assert.rejects(readJson(Readable.from([Buffer.alloc(2*1024*1024+1)])),{code:'LIMIT_BODY'})
})

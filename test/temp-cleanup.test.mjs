import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile,readFile,utimes,symlink,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pruneTemp,TEMP_RETENTION_MS} from '../lib/temp-cleanup.js'
test('prune only old regular files; never follow a symlink or delete recent data',async t=>{
 const root=await mkdtemp(join(tmpdir(),'oguri-prune-test-'))
 t.after(()=>rm(root,{recursive:true,force:true}))
 const dir=join(root,'tmp'),outside=join(root,'outside')
 await mkdir(dir);await mkdir(outside)
 await writeFile(join(dir,'old'),'old');await writeFile(join(dir,'recent'),'recent')
 await writeFile(join(outside,'keep'),'keep')
 const now=Date.now(),old=new Date(now-TEMP_RETENTION_MS-10000)
 await utimes(join(dir,'old'),old,old)
 await utimes(join(outside,'keep'),old,old)
 await symlink(outside,join(dir,'link'),'dir')
 const result=await pruneTemp(dir,{now})
 assert.equal(result.removed,1)
 assert.equal(await readFile(join(dir,'recent'),'utf8'),'recent')
 assert.equal(await readFile(join(outside,'keep'),'utf8'),'keep')
 await assert.rejects(readFile(join(dir,'old')), {code:'ENOENT'})
 assert.equal((await pruneTemp(join(dir,'link'))).removed,0)
})
test('missing directory is safe and aggressive retention is rejected',async t=>{
 const root=await mkdtemp(join(tmpdir(),'oguri-prune-test-'))
 t.after(()=>rm(root,{recursive:true,force:true}))
 assert.equal((await pruneTemp(join(root,'missing'))).removed,0)
 await assert.rejects(pruneTemp(root,{minAge:0}),/Invalid cleanup/)
})

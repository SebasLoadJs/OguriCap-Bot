import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { checkLock,summarizeAudit } from '../scripts/dependency-audit.mjs'
test('both committed lockfiles match manifests',()=>{
 for(const prefix of ['', 'frontend-next/']){
  const manifest=JSON.parse(fs.readFileSync(prefix+'package.json','utf8'))
  const lock=JSON.parse(fs.readFileSync(prefix+'package-lock.json','utf8'))
  assert.deepEqual(checkLock(manifest,lock),[])
 }
})
test('reject lock drift and unpinned Baileys',()=>{
 assert.equal(checkLock({dependencies:{a:'1'}},{lockfileVersion:3,packages:{'':{dependencies:{a:'2'}}}}).length,1)
 assert.equal(checkLock({dependencies:{baileys:'latest'}},{lockfileVersion:3,packages:{'':{dependencies:{baileys:'latest'}}}}).length,1)
 assert.equal(checkLock({dependencies:{baileys:'^7.0.0-rc14'}},{lockfileVersion:3,packages:{'':{dependencies:{baileys:'^7.0.0-rc14'}}}}).length,1)
 assert.deepEqual(checkLock({dependencies:{baileys:'7.0.0-rc14'}},{lockfileVersion:3,packages:{'':{dependencies:{baileys:'7.0.0-rc14'}}}}),[])
})
test('audit errors are not interpreted as zero vulnerabilities',()=>{
 assert.throws(()=>summarizeAudit({error:{message:'offline'}}))
 assert.throws(()=>summarizeAudit({metadata:{vulnerabilities:{high:0}},vulnerabilities:{}}))
})
test('production high and critical vulnerabilities block security job',()=>{
 const report={metadata:{vulnerabilities:{info:0,low:0,moderate:1,high:1,critical:0}},vulnerabilities:{a:{severity:'high',isDirect:true,fixAvailable:{version:'2',isSemVerMajor:true}}}}
 const result=summarizeAudit(report)
 assert.equal(result.blocked,true)
 assert.equal(result.packages[0].major,true)
 report.metadata.vulnerabilities.high=0
 assert.equal(summarizeAudit(report).blocked,false)
})

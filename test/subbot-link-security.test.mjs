import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source=fs.readFileSync(new URL('../plugins/sockets-serbot.js',import.meta.url),'utf8')
test('subbot linking no longer imports raw credentials or invokes legacy shell checksum',()=>{
 assert.doesNotMatch(source,/exec\(comb|writeFileSync\(pathCreds|crm[1-4]|drm[1-2]/)
 assert.match(source,/invalid_link_arguments/)
 assert.match(source,/private_chat_required/)
})

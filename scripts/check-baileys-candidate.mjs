import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import {readFile} from 'node:fs/promises'
import {inspectExportContract,normalizeBaileysModule} from '../src/adapters/whatsapp/module-contract.js'
const root=resolve(process.argv[2]||'.')
const req=createRequire(join(root,'package.json'))
const entry=req.resolve('baileys')
const ns=await import(pathToFileURL(entry).href)
const api=normalizeBaileysModule(ns)
const pack=api.proto?.Message
function probe(field,value,verify){
 try{const decoded=pack.decode(pack.encode(pack.fromObject({[field]:value})).finish());return !!verify(decoded[field])}catch{return false}
}
const protoChecks={
 soundSticker:['soundStickerMessage','audioStickerMessage'].filter(field=>probe(field,{message:{stickerMessage:{audioMessage:{seconds:1,mimetype:'audio/ogg; codecs=opus'}}}},x=>x?.message?.stickerMessage?.audioMessage?.seconds===1)),
 stickerPack:probe('stickerPackMessage',{name:'Probe',publisher:'OguriCap',stickers:[{fileName:'01.webp'}]},x=>x?.stickers?.[0]?.fileName==='01.webp'),
 nativeFlow:probe('interactiveMessage',{nativeFlowMessage:{buttons:[{name:'quick_reply',buttonParamsJson:'{}'}]}},x=>x?.nativeFlowMessage?.buttons?.[0]?.name==='quick_reply')
}
const info=inspectExportContract(ns)
console.log(JSON.stringify({candidateEntry:entry,exports:info,codec:protoChecks,livePairingVerified:false,liveDeliveryVerified:false,sessionMigrationVerified:false},null,2))
if(info.missing.length)process.exitCode=1

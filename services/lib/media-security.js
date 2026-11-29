import fs from 'node:fs/promises'
import path from 'node:path'
import { constants } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { fileTypeFromBuffer } from 'file-type'

export function mediaRoot(kind='media') { return path.resolve('storage',kind==='library'?'library':'media') }
export function canAccessMedia(user,record) {
 return Boolean(user?.username && (['owner','admin','administrador'].includes(String(user.rol||'').toLowerCase()) || record?.uploadedBy===user.username))
}
export function safeFilename(value) {
 const name=String(value||'').normalize('NFKC').trim()
 if(!name || name.length>180 || name==='.' || name==='..' || /[\\/\u0000-\u001f\u007f:]/.test(name)) throw Object.assign(new Error('Invalid filename'),{status:400})
 return name
}
export async function resolveMediaPath(root,relative) {
 if(typeof relative!=='string'||!relative||path.isAbsolute(relative)||relative.includes('\\')||relative.split('/').some(part=>!part||part==='.'||part==='..'||part.includes('\0'))) throw Object.assign(new Error('Invalid path'),{status:400})
 const canonical=await fs.realpath(root)
 const target=await fs.realpath(path.resolve(canonical,relative))
 if(!target.startsWith(canonical+path.sep)) throw Object.assign(new Error('Invalid path'),{status:403})
 return target
}
export async function identifyMedia(buffer) {
 if(!Buffer.isBuffer(buffer)||!buffer.length) throw Object.assign(new Error('Empty file'),{status:400})
 const type=await fileTypeFromBuffer(buffer).catch(()=>null)
 const allowed=new Set(['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','audio/mpeg','audio/ogg','audio/wav','audio/mp4','application/pdf'])
 if(!type||!allowed.has(type.mime)) throw Object.assign(new Error('Unsupported file type'),{status:415})
 return type
}
export async function sendPrivateFile(res,root,relative,{download=false,filename}={}) {
 const target=await resolveMediaPath(root,relative)
 const handle=await fs.open(target,constants.O_RDONLY|(constants.O_NOFOLLOW||0))
 try {
  const stat=await handle.stat()
  if(!stat.isFile()) throw Object.assign(new Error('Not a file'),{status:404})
  const header=Buffer.alloc(Math.min(stat.size,4100))
  await handle.read(header,0,header.length,0)
  const type=await fileTypeFromBuffer(header).catch(()=>null)
  const mime=type?.mime || 'application/octet-stream'
  const inline=!download && /^(image\/(jpeg|png|webp|gif|avif)|video\/(mp4|webm)|audio\/(mpeg|ogg|wav|mp4))$/.test(mime)
  res.statusCode=200
  res.setHeader('Content-Type',inline?mime:'application/octet-stream')
  res.setHeader('Content-Length',stat.size)
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox")
  const name=encodeURIComponent(filename||path.basename(target)).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16))
  res.setHeader('Content-Disposition',(inline?'inline':'attachment')+"; filename*=UTF-8''"+name)
  await pipeline(handle.createReadStream({start:0,autoClose:false}),res)
 }finally{await handle.close()}
}

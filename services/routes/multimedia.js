import fs from 'node:fs/promises'
import path from 'node:path'
import { randomInt, randomUUID } from 'node:crypto'
import { json,getJwtAuth,readBodyBuffer,clampInt } from '../middleware/core.js'
import { mediaRoot,canAccessMedia,safeFilename,identifyMedia,sendPrivateFile } from '../lib/media-security.js'

const visible = (panelDb,user) => Object.values(panelDb?.multimedia||{}).filter(record=>canAccessMedia(user,record))
function publicRecord(record) {
 const {path:internalPath,...safe}=record
 return {...safe,mimetype:record.contentType,url:'/api/multimedia/'+encodeURIComponent(record.id)}
}
export async function handleMultimedia({req,res,url,panelDb}) {
 const auth=await getJwtAuth(req)
 if(!auth.ok)return json(res,auth.status,{error:auth.error})
 const pathname=url.pathname,method=req.method.toUpperCase()
 const root=mediaRoot()
 const items=()=>visible(panelDb,auth.user)
 if((pathname==='/api/multimedia'||pathname==='/api/multimedia/upload')&&method==='POST') {
  let filePath,record
  try {
   // New frontend sends a raw file body, not multipart framing.
   if(/^multipart\//i.test(req.headers['content-type']||''))return json(res,415,{error:'Actualiza el panel para subir archivos'})
   const filename=safeFilename(url.searchParams.get('filename')||'archivo')
   const buffer=await readBodyBuffer(req,{limitBytes:50*1024*1024})
   const type=await identifyMedia(buffer)
   await fs.mkdir(root,{recursive:true})
   const stored=randomUUID()+'.'+type.ext
   filePath=path.join(root,stored)
   await fs.writeFile(filePath,buffer,{flag:'wx',mode:0o600})
   panelDb.multimedia ||= {}
   let id
   do{id=randomInt(1,2**48-1)}while(Object.hasOwn(panelDb.multimedia,id))
   record={id,filename,path:filePath,size:buffer.length,contentType:type.mime,uploadedAt:new Date().toISOString(),uploadedBy:auth.user.username}
   panelDb.multimedia[id]=record
   if(global.db?.write)await global.db.write()
   return json(res,200,{success:true,file:publicRecord(record)})
  }catch(error){
   if(record&&panelDb.multimedia?.[record.id]===record)delete panelDb.multimedia[record.id]
   if(filePath)await fs.unlink(filePath).catch(()=>{})
   return json(res,error.code==='LIMIT_BODY'?413:error.status||500,{error:'No se pudo subir el archivo'})
  }
 }
 if(pathname==='/api/multimedia'&&method==='GET'){
  const search=(url.searchParams.get('search')||'').toLowerCase().slice(0,200),type=url.searchParams.get('type')
  const list=items().filter(r=>String(r.filename||'').toLowerCase().includes(search)&&(!type||type==='all'||(type==='document'?!/^(image|video|audio)\//.test(r.contentType):String(r.contentType||'').startsWith(type+'/'))))
  const page=clampInt(url.searchParams.get('page'),{min:1,max:100000,fallback:1}),limit=clampInt(url.searchParams.get('limit'),{min:1,max:100,fallback:12})
  return json(res,200,{items:list.slice((page-1)*limit,page*limit).map(publicRecord),total:list.length,pagination:{page,limit,total:list.length,totalPages:Math.ceil(list.length/limit)}})
 }
 if(pathname==='/api/multimedia/stats'&&method==='GET')return json(res,200,{total:items().length})
 const match=pathname.match(/^\/api\/multimedia\/([^/]+)$/)
 if(match&&method==='GET'){
  const id=decodeURIComponent(match[1]),record=items().find(r=>String(r.id)===id)
  if(!record?.path)return json(res,404,{error:'Archivo no encontrado'})
  try{await sendPrivateFile(res,root,path.relative(root,path.resolve(record.path)).split(path.sep).join('/'),{filename:record.filename});return}
  catch(error){if(res.headersSent){res.destroy();return}return json(res,error.status||404,{error:'Archivo no disponible'})}
 }
 // No destructive implementation until storage references and retention are audited.
 return json(res,404,{error:'Ruta no encontrada'})
}

import {stickerCatalog,CATALOG_LIMITS} from '../lib/community-sticker-catalog.js'
import {stickerLibrary,libraryIdentity} from '../lib/sticker-library.js'
import {sendCard,safeReact} from '../lib/oguri-ui.js'

const moderation=new Set(['revisarpacks','verpack','aprobarpack','rechazarpack'])
const errors={invalid_identity:'No pude identificar tu cuenta.',invalid_name:'Nombre inválido.',already_published:'Ya publicaste esta versión del paquete.',publication_limit:'Puedes tener hasta 2 publicaciones activas.',catalog_full:'El catálogo alcanzó su capacidad.',pack_missing:'El paquete no existe o no está disponible.',forbidden:'Acceso restringido.',collection_missing:'No existe la colección.',collection_empty:'La colección está vacía.',sticker_limit:'Tu biblioteca está llena.',collection_limit:'Tu biblioteca alcanzó el límite de colecciones.',invalid_pack:'El paquete no es válido.'}
const handler=async(m,{conn,command,text='',usedPrefix='#',isOwner=false,isROwner=false})=>{
 const prefix=usedPrefix||'#',value=String(text||'').trim()
 const card=(body,lines=[])=>sendCard(conn,m,{title:'STICKER STUDIO · COMUNIDAD',body,lines})
 const admin=isOwner===true||isROwner===true
 try{
  const bot=conn.user?.jid||conn.user?.id,scope=libraryIdentity(bot,bot),owner=libraryIdentity(bot,m.sender)
  if(moderation.has(command)&&!admin)return card('Solo el propietario del bot puede moderar publicaciones.')
  if(command==='publicarpack'){
   const [collection,consent,...extra]=value.split('|').map(s=>s.trim())
   if(!collection||consent!=='PUBLICAR'||extra.length)return card('Al publicar, autorizas a otros usuarios a descargar una copia de los stickers, incluidos sus metadatos. Comparte solo contenido que tengas permiso de distribuir. Se requiere aprobación del propietario del bot.',[prefix+'publicarpack Nombre de colección | PUBLICAR'])
   const exported=await stickerLibrary.exportCollection(owner,collection)
   const pack=await stickerCatalog.publish(scope,owner,exported.buffer)
   return card('Paquete enviado a revisión.',[pack.name+' · '+pack.count+' stickers','ID: '+pack.id,'Estado: pendiente',prefix+'retirarpack '+pack.id])
  }
  if(command==='catalogostickers'||command==='mispaquetes'||command==='revisarpacks'){
   const options=command==='mispaquetes'?{owner}:command==='revisarpacks'?{moderator:true}:{}
   const result=await stickerCatalog.list(scope,value,options)
   return card(result.total+' paquetes encontrados',result.items.length?result.items.map(p=>'✧ '+p.name+' · '+p.count+' stickers\n  ID: '+p.id+' · '+(p.status==='approved'?'Aprobado':'Pendiente')+'\n  '+prefix+(command==='revisarpacks'?'verpack ':command==='mispaquetes'?'retirarpack ':'descargarpack ')+p.id):['No hay paquetes disponibles.'])
  }
  if(command==='aprobarpack'){
   const result=await stickerCatalog.approve(scope,value,admin)
   return card('Paquete aprobado: '+result.name)
  }
  if(command==='retirarpack'||command==='rechazarpack'){
   const result=await stickerCatalog.remove(scope,value,{owner,moderator:command==='rechazarpack'&&admin})
   return card('Paquete retirado: '+result.name)
  }
  if(command==='verpack'||command==='descargarpack'){
   if(command==='verpack'&&m.isGroup)return card('Revisa el contenido pendiente en un chat privado.')
   const result=await stickerCatalog.get(scope,value,{moderator:command==='verpack'&&admin})
   await conn.sendMessage(m.chat,{document:result.buffer,mimetype:'application/zip',fileName:'oguricap-stickers.zip',caption:result.name+' · '+result.count+' stickers'+(command==='verpack'?' · Vista de moderación':' · Colección ZIP de OguriCap')},{quoted:m})
   return safeReact(m,'✅')
  }
  if(command==='importarpack'){
   const [id,name,...extra]=value.split('|').map(s=>s.trim())
   if(!id||extra.length)return card('Indica el ID del paquete.',[prefix+'importarpack ID | Nombre opcional'])
   const result=await stickerCatalog.get(scope,id)
   const imported=await stickerLibrary.importCollection(owner,result.buffer,name||undefined)
   return card('Colección: '+imported.name,['Importados: '+imported.imported,'Duplicados omitidos: '+imported.duplicates])
  }
 }catch(error){return card(errors[error?.message]||'No pude completar la operación del catálogo.')}
}
handler.help=['publicarpack <colección> | PUBLICAR','catalogostickers [búsqueda]','mispaquetes','descargarpack <id>','importarpack <id> | <nombre>','retirarpack <id>']
handler.tags=['sticker']
handler.command=['publicarpack','catalogostickers','mispaquetes','descargarpack','importarpack','retirarpack','revisarpacks','verpack','aprobarpack','rechazarpack']
export default handler

import { PACK_LIMITS } from '../lib/sticker-pack-import.js'
import { stickerLibrary,libraryIdentity,LIBRARY_LIMITS } from '../lib/sticker-library.js'
import { sendCard,safeReact } from '../lib/oguri-ui.js'
import { sticker6 } from '../lib/sticker.js'

const errors={
 invalid_identity:'No pude identificar tu cuenta.',
 invalid_name:'Usa un nombre de 1 a 40 caracteres.',
 collection_missing:'No existe esa colección.',
 collection_exists:'Ya tienes una colección con ese nombre.',
 collection_limit:'Alcanzaste el límite de 5 colecciones.',
 sticker_limit:'Tu biblioteca está llena. Elimina un sticker para continuar.',
 sticker_missing:'No encontré ese sticker en tu biblioteca.',
 invalid_sticker:'El archivo no es un sticker válido.',
 storage_full:'La biblioteca del servidor alcanzó su límite.',
 sticker_duplicate:'Ya tienes ese sticker en la colección de destino.',
 default_collection:'Favoritos es tu colección predeterminada y no se puede renombrar ni eliminar.',
 collection_not_empty:'Mueve o elimina sus stickers antes de borrar la colección.',
 collection_empty:'La colección está vacía.',
 invalid_pack:'El ZIP no es una colección válida de OguriCap o supera los límites.'
}
const handler=async(m,{conn,command,text='',usedPrefix='#'})=>{
 const prefix=usedPrefix||'#',card=(body,lines=[])=>sendCard(conn,m,{title:'STICKER STUDIO · BIBLIOTECA',body,lines})
 try{
  const owner=libraryIdentity(conn.user?.jid||conn.user?.id,m.sender)
  const value=String(text||'').trim()
  if(command==='buscarsticker'){
   if(!value)return card('Escribe el nombre de un sticker o colección.',[prefix+'buscarsticker anime'])
   const results=await stickerLibrary.search(owner,value)
   return card(results.length+' coincidencias',results.length?results.map(s=>'✧ '+s.name+' · '+s.collection+'\n  ID: '+s.id):['No encontré coincidencias.'])
  }
  if(['renombrarsticker','moversticker','renombrarcoleccion'].includes(command)){
   const parts=value.split('|').map(s=>s.trim())
   if(parts.length!==2||parts.some(s=>!s))return card('Separa los dos valores con |.',[prefix+command+' '+(command==='renombrarcoleccion'?'Nombre anterior | Nuevo nombre':'ID | '+(command==='moversticker'?'Colección':'Nuevo nombre'))])
   if(command==='renombrarsticker'){
    const result=await stickerLibrary.renameSticker(owner,...parts)
    return card('Sticker renombrado: '+result.name)
   }
   if(command==='moversticker'){
    const result=await stickerLibrary.moveSticker(owner,...parts)
    return card(result.name+' → '+result.collection)
   }
   const name=await stickerLibrary.renameCollection(owner,...parts)
   return card('Colección renombrada: '+name)
  }
  if(command==='borrarcoleccion'){
   const name=await stickerLibrary.removeCollection(owner,value)
   return card('Colección eliminada: '+name)
  }
  if(command==='importarcoleccion'){
   if(m.isGroup)return card('Por privacidad, importa tus colecciones en un chat privado con el bot.')
   const q=m.quoted||m
   const data=q.msg||q
   const mime=data.mimetype||q.mediaType||q.mtype||''
   if(typeof q.download!=='function'||!(/^(application\/(zip|x-zip-compressed|octet-stream)|documentMessage)$/i.test(mime)&&/\.zip$/i.test(data.fileName||'')))return card('Responde a un ZIP exportado por OguriCap.',[prefix+'importarcoleccion [Nuevo nombre]'])
   const size=Number(data.fileLength)
   if(!Number.isSafeInteger(size)||size<=0||size>PACK_LIMITS.archive)return card('El tamaño del ZIP no es válido o supera el límite.')
   const archive=await q.download()
   const imported=await stickerLibrary.importCollection(owner,archive,value||undefined)
   return card('Colección: '+imported.name,['✧ Importados: '+imported.imported,'✧ Duplicados omitidos: '+imported.duplicates,prefix+'misstickers '+imported.name])
  }
  if(command==='exportarcoleccion'){
   if(m.isGroup)return card('Por privacidad, exporta tus colecciones en un chat privado con el bot.')
   if(!value)return card('Indica la colección que deseas exportar.',[prefix+'exportarcoleccion Favoritos'])
   const pack=await stickerLibrary.exportCollection(owner,value)
   await conn.sendMessage(m.chat,{document:pack.buffer,mimetype:'application/zip',fileName:'oguricap-stickers.zip',caption:'Colección: '+pack.name+' · '+pack.count+' stickers. Archivo ZIP, no paquete nativo de WhatsApp.'},{quoted:m})
   return safeReact(m,'✅')
  }
  if(command==='crearcoleccion'){
   const name=await stickerLibrary.createCollection(owner,value)
   return card('Colección creada: '+name,[prefix+'guardasticker Nombre | '+name])
  }
  if(command==='colecciones'){
   const data=await stickerLibrary.list(owner)
   return card(data.collections.length+'/'+LIBRARY_LIMITS.collections+' colecciones',data.collections.map(name=>'✧ '+name))
  }
  if(command==='guardasticker'){
   const q=m.quoted
   if(!q||typeof q.download!=='function')return card('Responde a un sticker con el comando.',[prefix+'guardasticker Nombre | Colección'])
   const mime=(q.msg||q).mimetype||q.mediaType||q.mtype||''
   if(!/^(image\/webp|stickerMessage)$/i.test(mime))return card('Responde a un sticker de WhatsApp.')
   if(Number((q.msg||q).fileLength)>LIBRARY_LIMITS.stickerBytes)return card('El sticker supera el límite de tamaño.')
   const [name,collection]=value.split('|').map(s=>s.trim())
   const raw=await q.download()
   // Normalize and validate real WebP using the existing bounded conversion engine.
   const normalized=await sticker6(raw,false)
   const saved=await stickerLibrary.save(owner,normalized,name||'Sticker',collection||'Favoritos')
   return card(saved.duplicate?'Este sticker ya está guardado.':'Sticker guardado.',[saved.name+' · '+saved.collection,'ID: '+saved.id,prefix+'enviarsticker '+saved.id])
  }
  if(command==='misstickers'){
   const data=await stickerLibrary.list(owner,value||undefined)
   return card(data.total+'/'+LIBRARY_LIMITS.stickers+' stickers guardados',data.stickers.length?data.stickers.map(s=>'✧ '+s.name+' · '+s.collection+'\n  ID: '+s.id):['No hay stickers en esta colección.','Responde a uno con '+prefix+'guardasticker'])
  }
  if(command==='enviarsticker'){
   const buffer=await stickerLibrary.get(owner,value)
   await conn.sendMessage(m.chat,{sticker:buffer},{quoted:m})
   return safeReact(m,'✅')
  }
  if(command==='borrarsticker'){
   const deleted=await stickerLibrary.remove(owner,value)
   return card('Eliminado de tu biblioteca: '+deleted.name)
  }
 }catch(error){
  return card(errors[error?.message]||'No pude completar la operación de biblioteca. Intenta nuevamente.')
 }
}
handler.help=['guardasticker <nombre> | <colección>','misstickers [colección]','enviarsticker <id>','borrarsticker <id>','crearcoleccion <nombre>','colecciones','buscarsticker <nombre>','renombrarsticker <id> | <nombre>','moversticker <id> | <colección>','renombrarcoleccion <anterior> | <nuevo>','borrarcoleccion <nombre>','exportarcoleccion <nombre>','importarcoleccion [nombre]']
handler.tags=['sticker']
handler.command=['guardasticker','misstickers','enviarsticker','borrarsticker','crearcoleccion','colecciones','buscarsticker','renombrarsticker','moversticker','renombrarcoleccion','borrarcoleccion','exportarcoleccion','importarcoleccion']
export default handler

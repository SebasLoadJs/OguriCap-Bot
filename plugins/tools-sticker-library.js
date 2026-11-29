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
 storage_full:'La biblioteca del servidor alcanzó su límite.'
}
const handler=async(m,{conn,command,text='',usedPrefix='#'})=>{
 const prefix=usedPrefix||'#',card=(body,lines=[])=>sendCard(conn,m,{title:'STICKER STUDIO · BIBLIOTECA',body,lines})
 try{
  const owner=libraryIdentity(conn.user?.jid||conn.user?.id,m.sender)
  const value=String(text||'').trim()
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
handler.help=['guardasticker <nombre> | <colección>','misstickers [colección]','enviarsticker <id>','borrarsticker <id>','crearcoleccion <nombre>','colecciones']
handler.tags=['sticker']
handler.command=['guardasticker','misstickers','enviarsticker','borrarsticker','crearcoleccion','colecciones']
export default handler

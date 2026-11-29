// Presentation is separate from the event schema: operator language, not internal keys.
const messageTypes={conversation:'Texto',extendedTextMessage:'Texto',imageMessage:'Imagen',videoMessage:'Video',audioMessage:'Audio',stickerMessage:'Sticker',documentMessage:'Documento',contactMessage:'Contacto',contactsArrayMessage:'Contactos',reactionMessage:'Reacción',pollCreationMessage:'Encuesta',interactiveResponseMessage:'Respuesta interactiva'}
const reasons={owner:'Solo para el dueño',rowner:'Solo para los creadores',premium:'Requiere Premium',group:'Solo en grupos',admin:'Requiere un administrador',botAdmin:'El bot necesita ser administrador',private_policy:'No disponible en privado',admin_mode:'Modo administrador',self_mode:'Modo privado del bot',primary_bot:'Otro bot está a cargo',antibot:'Mensaje de otro bot',group_disabled:'Bot desactivado en el grupo',user_banned:'Usuario bloqueado'}
export function presentEvent(event){
 const c=event.context||{}
 const instance=c.instance==='subbot'?'Subbot':'Bot principal'
 const command=c.command||'Comando'
 const duration=typeof c.durationMs==='number'?' · '+c.durationMs+' ms':''
 const reference=c.reference?' · Ref. '+c.reference:''
 const error=[c.errorType,c.errorCode,c.detail,c.frames].filter(Boolean).join(' · ')
 switch(event.eventCode){
  case 'SESSION_CONNECTED':return instance+' conectado a: '+(c.pushname||'Nombre no disponible')+(c.phone?' ('+c.phone+')':'')
  case 'PLUGINS_LOADED':return typeof c.count==='number'?c.count+' módulos cargados correctamente':'Módulos cargados'
  case 'MESSAGE_INGRESS':return 'Mensaje recibido · '+instance+' · '+(c.chatType==='group'?'Grupo':'Chat privado')+reference
  case 'MESSAGE_RECEIVED':return 'Mensaje leído · '+(messageTypes[c.messageType]||'Otro tipo')+(c.pushname?' · '+c.pushname:'')+(c.sender?' ('+c.sender+')':'')+(c.preview?' · '+c.preview:'')+reference
  case 'MESSAGE_FINISHED':return 'Mensaje procesado'+duration+reference
  case 'COMMAND_MATCHED':return 'Comando reconocido: '+command+reference
  case 'COMMAND_STARTED':return 'Ejecutando: '+command+reference
  case 'COMMAND_COMPLETED':return 'Comando '+command+' completado'+duration
  case 'COMMAND_BLOCKED':return command+' no disponible · '+(reasons[c.reason]||'Acceso restringido')+reference
  case 'COMMAND_FAILED':return 'No se pudo ejecutar '+command+duration+reference+(error?' · '+error:'')
  case 'HANDLER_FAILED':return 'No se pudo procesar el mensaje'+reference+(error?' · '+error:'')
  default:return event.message||''
 }
}

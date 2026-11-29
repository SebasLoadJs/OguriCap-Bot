import {fileURLToPath} from 'node:url'
import {pruneTemp} from '../lib/temp-cleanup.js'
import {sendCard,safeReact} from '../lib/oguri-ui.js'
const root=fileURLToPath(new URL('../tmp/',import.meta.url))
const handler=async(m,{conn,command,isROwner})=>{
 if(!isROwner)return
 if(['delai','dsowner'].includes(command))return sendCard(conn,m,{title:'SESIONES PROTEGIDAS',body:'La eliminación de claves de sesión por chat está deshabilitada. Usa un respaldo y el procedimiento de recuperación documentado.'})
 const result=await pruneTemp(root)
 await sendCard(conn,m,{title:'LIMPIEZA TEMPORAL',lines:['Archivos antiguos eliminados: '+result.removed,'Archivos omitidos: '+result.skipped,'Errores: '+result.errors],footer:'Solo archivos temporales propios con más de 24 horas. Las sesiones se conservan.'})
 await safeReact(m,'✅')
}
handler.help=['cleartmp','vaciartmp']
handler.tags=['owner']
handler.rowner=true
handler.command=['delai','dsowner','cleartmp','vaciartmp']
export default handler

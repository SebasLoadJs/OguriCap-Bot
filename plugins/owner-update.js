import {existsSync} from 'node:fs'
import {sendCard} from '../lib/oguri-ui.js'
const handler=async(m,{conn,text,isROwner})=>{
 if(!isROwner)return
 // Deployments are explicit operator actions. Do not mutate running code or accept shell input.
 const body=existsSync('./.git')?'Desde la terminal del servidor ejecuta ./oguricap.sh update para respaldar, comprobar y actualizar el repositorio.':'Este despliegue no contiene el repositorio Git. Actualiza la imagen desde el host con el procedimiento Docker documentado.'
 return sendCard(conn,m,{title:'ACTUALIZACIÓN SEGURA',body,footer:'No se modificaron archivos ni se ejecutaron comandos.'})
}
handler.help=['update']
handler.tags=['owner']
handler.rowner=true
handler.command=['update','fix','actualizar']
export default handler

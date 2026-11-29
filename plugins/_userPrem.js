import {expirePremium,premiumStatus} from '../lib/premium-engine.js'

// Entitlement checks are immediate. Cleanup only touches the current sender,
// avoiding a full user scan and a burst of DMs for every incoming message.
export async function all(m){
 const jid=m?.sender,user=global.db?.data?.users?.[jid]
 if(!user||!expirePremium(user))return
 if(premiumStatus(user,{sender:jid,allowlist:global.prems}).active)return
 try{
  await this.sendMessage(jid,{text:'୨୧ *PREMIUM*\n\nTu membresía temporal ha finalizado.'})
 }catch{ /* expiry remains committed if notification fails */ }
}

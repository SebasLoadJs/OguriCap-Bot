// The legacy socket API accepts scalar copy codes and arrays of code tuples.
export function buildLegacyFlowButtons(buttons=[],copy=null,urls=[],list=[]) {
 const result=[]
 for(const btn of Array.isArray(buttons)?buttons:[]) {
  if(!Array.isArray(btn)||!String(btn[0]??'').trim()||!String(btn[1]??'').trim())continue
  result.push({name:'quick_reply',buttonParamsJson:JSON.stringify({display_text:String(btn[0]).slice(0,24),id:String(btn[1]).slice(0,200)})})
 }
 for(const entry of Array.isArray(copy)?copy:[copy]){
  const value=Array.isArray(entry)?entry[0]:entry
  if(!['string','number'].includes(typeof value)||!String(value).trim())continue
  result.push({name:'cta_copy',buttonParamsJson:JSON.stringify({display_text:'Copy',copy_code:String(value).slice(0,200)})})
 }
 for(const entry of Array.isArray(urls)?urls:[]){
  if(!Array.isArray(entry)||!String(entry[0]??'').trim())continue
  try{
   const url=new URL(entry[1])
   if(url.protocol!=='https:'||url.username||url.password)continue
   result.push({name:'cta_url',buttonParamsJson:JSON.stringify({display_text:String(entry[0]).slice(0,24),url:url.href,merchant_url:url.href})})
  }catch{}
 }
 for(const entry of Array.isArray(list)?list:[]){
  if(!Array.isArray(entry)||!entry[0]||!Array.isArray(entry[1])||!entry[1].length)continue
  result.push({name:'single_select',buttonParamsJson:JSON.stringify({title:String(entry[0]).slice(0,24),sections:entry[1]})})
 }
 return result
}
export function normalizeCarouselMessages(messages) {
 if(!Array.isArray(messages)||messages.length<1||messages.length>10||messages.some(row=>!Array.isArray(row)))throw Error('Expected 1–10 carousel cards')
 return messages
}

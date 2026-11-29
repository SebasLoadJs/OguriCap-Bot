// Optional FIFO per socket, bounded waiting; no polling interval or detached work.
const queues=new WeakMap()
export function acquireMessageTurn(socket,{maxWaiting=100,timeoutMs=30000}={}){
 let state=queues.get(socket)
 if(!state){state={busy:false,waiting:[]};queues.set(socket,state)}
 function grant(){
  state.busy=true
  let released=false
  return ()=>{
   if(released)return
   released=true
   const next=state.waiting.shift()
   if(next){clearTimeout(next.timer);next.resolve(grant())}
   else state.busy=false
  }
 }
 if(!state.busy)return Promise.resolve(grant())
 if(state.waiting.length>=maxWaiting)return Promise.reject(new Error('MESSAGE_QUEUE_FULL'))
 return new Promise((resolve,reject)=>{
  const item={resolve,timer:null}
  item.timer=setTimeout(()=>{
   const i=state.waiting.indexOf(item)
   if(i!==-1){state.waiting.splice(i,1);reject(new Error('MESSAGE_QUEUE_TIMEOUT'))}
  },timeoutMs)
  state.waiting.push(item)
 })
}

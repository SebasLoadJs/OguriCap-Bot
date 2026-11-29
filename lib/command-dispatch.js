// Match literal and regular-expression prefixes without sharing RegExp state.
export function matchCommandPrefix(prefix, text) {
  const input = typeof text === 'string' ? text : ''
  for (const item of Array.isArray(prefix) ? prefix : [prefix]) {
    if (!(item instanceof RegExp) && (typeof item !== 'string' || !item)) continue
    const regex = item instanceof RegExp
      ? new RegExp(item.source, item.flags)
      : new RegExp(item.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    const match = regex.exec(input)
    if (match && match.index === 0 && match[0].length) return [match, regex]
  }
  return [null, null]
}

// Isolate failures in individual messages without skipping the rest of a batch.
export async function processMessageBatch(update, process, onError = () => {}) {
  if (!Array.isArray(update?.messages)) return
  for (const message of update.messages) {
    if (!message) continue
    try {
      await process({ ...update, messages: [message] }, message)
    } catch (error) {
      onError(error)
    }
  }
}

export function commandMatches(pattern,command){
 if(typeof command!=='string'||!command)return false
 return (Array.isArray(pattern)?pattern:[pattern]).some(item=>item instanceof RegExp?new RegExp(item.source,item.flags).test(command):typeof item==='string'&&item===command)
}
export function parseCommand(prefix,text){
 const [match]=matchCommandPrefix(prefix,text)
 if(!match)return null
 const usedPrefix=match[0],noPrefix=text.slice(usedPrefix.length),parts=noPrefix.trim().split(/\s+/).filter(Boolean)
 return {usedPrefix,noPrefix,command:(parts.shift()||'').toLowerCase(),args:parts}
}

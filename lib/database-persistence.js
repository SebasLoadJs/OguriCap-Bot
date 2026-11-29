// Serialize writers within a process; a rejected write never poisons the queue.
export function createWriteQueue() {
  let tail = Promise.resolve()
  return task => {
    const current = tail.then(task)
    tail = current.catch(() => {})
    return current
  }
}

export async function executeTransaction(pool, statements) {
  const client = await pool.connect()
  let discard = false
  try {
    await client.query('BEGIN')
    const results = []
    for (const [sql, params] of statements) results.push(await client.query(sql, params))
    await client.query('COMMIT')
    return results
  } catch (error) {
    try { await client.query('ROLLBACK') } catch { discard = true }
    throw error
  } finally { client.release(discard) }
}

export function trackedCollection(raw, dirty) {
  const proxies = new Map()
  const wrap = (value, key) => {
    if (!value || typeof value !== 'object' || (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)) return value
    if (!proxies.has(key)) proxies.set(key,new WeakMap())
    const cache = proxies.get(key)
    if (cache.has(value)) return cache.get(value)
    const proxy = new Proxy(value, {
      get(target,prop,receiver) { return wrap(Reflect.get(target,prop,receiver),key) },
      set(target,prop,v) { const ok=Reflect.set(target,prop,v); if(ok) dirty.add(key); return ok },
      deleteProperty(target,prop) { const ok=Reflect.deleteProperty(target,prop); if(ok) dirty.add(key); return ok },
      defineProperty(target,prop,descriptor) { const ok=Reflect.defineProperty(target,prop,descriptor); if(ok) dirty.add(key); return ok }
    })
    cache.set(value,proxy)
    return proxy
  }
  return new Proxy(raw,{
    get(target,key) { return typeof key === 'string' ? wrap(Reflect.get(target,key),key) : Reflect.get(target,key) },
    set(target,key,value) { const ok=Reflect.set(target,key,value); if(ok && typeof key==='string') dirty.add(key); return ok },
    deleteProperty(target,key) { const ok=Reflect.deleteProperty(target,key); if(ok && typeof key==='string') {dirty.add(key);proxies.delete(key)} return ok }
  })
}

// Distinguish repeated references from true cycles; panel aliases intentionally share arrays.
export function serializeState(value) {
  const ancestors=[]
  return JSON.stringify(value,function(key,val) {
    if(typeof val==='function'||typeof val==='bigint') return undefined
    if(typeof val==='number'&&!Number.isFinite(val)) return null
    if(val && typeof val==='object') {
      while(ancestors.length && ancestors.at(-1)!==this) ancestors.pop()
      if(ancestors.includes(val)) return '[Circular]'
      ancestors.push(val)
    }
    return val
  })
}

// Socket identity is not proof of a live WhatsApp connection.
export function socketReadyState(conn) {
  return conn?.ws?.socket?.readyState ?? conn?.ws?.readyState ?? conn?.ws?.ws?.readyState ?? null
}

export function connectionState(conn, reported = conn?.oguriConnectionState) {
  if (!conn) return 'disconnected'
  const ready = socketReadyState(conn)
  if (ready === 2 || ready === 3 || ['close','closed','disconnected'].includes(reported)) return 'disconnected'
  if (conn.qr && reported !== 'open') return 'qr_pending'
  if (ready === 0 || reported === 'connecting') return 'connecting'
  if (reported === 'open' && (conn.user?.id || conn.user?.jid) && (ready === null || ready === 1)) return 'connected'
  if (!reported && conn.isConnected === true && (conn.user?.id || conn.user?.jid) && (ready === null || ready === 1)) return 'connected'
  return 'connecting'
}

export function subbotConnectionCounts(conns = []) {
  const sockets = [...new Set(Array.isArray(conns) ? conns.filter(Boolean) : [])]
  return { total: sockets.length, connected: sockets.filter(c => connectionState(c) === 'connected').length }
}

export function readinessSnapshot({ conn, reported, db, maintenance = false }) {
  const bot = connectionState(conn, reported)
  const dataLoaded = Boolean(db?.data)
  return { ready: bot === 'connected' && dataLoaded && !maintenance,
    bot, dataLoaded, maintenance: Boolean(maintenance) }
}

export function shouldReconnectMain({ source, current, state, manualDisconnect, reason }) {
  return source === current && state === 'close' && !manualDisconnect &&
    ![401, 403, 440].includes(Number(reason))
}

// One pending reconnect per socket. The caller rechecks eligibility after the delay.
export function createReconnectGate() {
  const active = new WeakSet()
  return async (socket, work) => {
    if (!socket || active.has(socket)) return false
    active.add(socket)
    try { await work(); return true }
    finally { active.delete(socket) }
  }
}

// A new connection transition invalidates asynchronous work from the previous state.
export function createConnectionRevision(){
 const revisions=new WeakMap()
 return (socket,state)=>{
  let entry=revisions.get(socket)
  if(!entry||(state&&state!==entry.state)){entry={state};revisions.set(socket,entry)}
  return ()=>revisions.get(socket)===entry
 }
}

// Buffer early connection updates until the runtime is ready. Keep the queue bounded
// and invoke handlers synchronously in arrival order (do not await reconnect delays).
export function captureConnectionUpdates(socket, { limit = 64, onError = () => {} } = {}) {
  const queue = []
  let stopped = false
  const capture = update => {
    if (queue.length >= limit) queue.shift()
    queue.push(update)
  }
  socket.ev.on('connection.update', capture)
  function detach() {
    if (stopped) return false
    stopped = true
    socket.ev.off('connection.update', capture)
    return true
  }
  return {
    discard() { detach(); queue.length = 0 },
    replay(handler) {
      if (!detach()) return 0
      const updates = queue.splice(0)
      for (const update of updates) {
        try { Promise.resolve(handler(update)).catch(onError) }
        catch (error) { onError(error) }
      }
      return updates.length
    }
  }
}

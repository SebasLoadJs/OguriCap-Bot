// Transport-independent queue; instantiate once per authorized music session.
export function createMusicQueue({ maxTracks = 100 } = {}) {
 if (!Number.isInteger(maxTracks) || maxTracks < 1 || maxTracks > 1000) throw new RangeError('Invalid queue limit')
 const pending = []
 let current = null, sequence = 0, repeat = 'off'
 const clean = value => Array.from(String(value ?? '').replace(/[\p{C}*_~\x60]/gu, ' ').replace(/\s+/g, ' ').trim()).slice(0, 120).join('')
 const activate = track => Object.freeze({ track, token: ++sequence })
 function start() {
  if (!current && pending.length) current = activate(pending.shift())
  return current
 }
 function advance(token, natural) {
  if (!current || current.token !== token) return null
  const track = current.track
  current = null
  if (natural && repeat === 'track') return (current = activate(track))
  if (natural && repeat === 'queue') pending.push(track)
  return start()
 }
 return {
  add(input) {
   const videoId = String(input?.videoId ?? '')
   if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) throw new Error('Invalid video ID')
   if (pending.length + Number(Boolean(current)) >= maxTracks) throw new RangeError('Queue full')
   pending.push(Object.freeze({ videoId, title: clean(input.title) || 'Sin título', artist: clean(input.artist ?? input.author?.name), url: 'https://youtu.be/' + videoId }))
   return pending.length
  },
  start,
  finish: token => advance(token, true),
  fail: token => advance(token, false),
  skip: () => current ? advance(current.token, false) : null,
  stop() { current = null; pending.length = 0; repeat = 'off' },
  setRepeat(mode) {
   if (!['off', 'track', 'queue'].includes(mode)) throw new Error('Invalid repeat mode')
   repeat = mode
  },
  snapshot: () => ({ current, pending: [...pending], repeat })
 }
}

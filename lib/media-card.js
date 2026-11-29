import { renderCard } from './oguri-ui.js'

// The range response can contain the entire file if the provider ignores Range.
// Read headers only; release the response body and timeout in every path.
export async function probeMediaHeaders(url, { fetcher = global.fetch, agent, timeoutMs = 8000 } = {}) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  let res
  const empty = { contentType: null, totalBytes: null }
  try {
    res = await fetcher(url, { signal: controller.signal, agent, headers: { Range: 'bytes=0-0', 'User-Agent': 'Mozilla/5.0' } })
    if (!res?.ok) return empty
    const ct = res.headers.get('content-type')
    const cr = res.headers.get('content-range')
    const total = cr?.match(/\/(\d+)\s*$/)?.[1] || (res.status !== 206 ? res.headers.get('content-length') : null)
    const bytes = Number(total)
    return { contentType: ct ? ct.toLowerCase() : null, totalBytes: Number.isFinite(bytes) && bytes > 0 ? bytes : null }
  } catch { return empty }
  finally {
    clearTimeout(timeout)
    try {
      if (typeof res?.body?.destroy === 'function') res.body.destroy()
      else if (typeof res?.body?.cancel === 'function') void res.body.cancel().catch(() => {})
    } catch {}
  }
}

export function renderMediaCard({ title = 'MEDIA STUDIO', name, fields = [], url }) {
  return renderCard({ title, body: String(name || 'Contenido').slice(0, 200),
    lines: [...fields.filter(([, value]) => value != null && String(value).trim()).map(([key,value]) =>
      `✧ ${key} · ${String(value).slice(0, 160)}`), ...(url ? [String(url)] : [])],
    footer: 'OguriCap · Preparando tu contenido' })
}

export async function sendMediaCard(conn, message, card) {
  const text = renderMediaCard(card)
  // Presentation must not prevent delivery of the requested media.
  if (typeof card.thumbnail === 'string' && /^https:\/\//i.test(card.thumbnail)) {
    try {
      return await conn.sendMessage(message.chat, { image: { url: card.thumbnail }, caption: text }, { quoted: message })
    } catch (error) { console.warn('[MEDIA_CARD_FALLBACK]', error?.name || typeof error) }
  }
  return conn.sendMessage(message.chat, { text }, { quoted: message })
}

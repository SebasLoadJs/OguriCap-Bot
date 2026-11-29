// Native Flow adapter: one validated list with a complete text alternative.
export function buildSelectButton({ title, section, rows }) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 10) throw new RangeError('Expected 1–10 rows')
  const ids = new Set()
  const normalized = rows.map(row => {
    const id = String(row.id || '').trim()
    const label = String(row.title || '').trim()
    if (!id || id.length > 200 || ids.has(id) || !label) throw new Error('Invalid interactive row')
    ids.add(id)
    return { id, title: label.slice(0, 64), description: String(row.description || '').slice(0, 100),
      ...(row.header ? { header: String(row.header).slice(0, 64) } : {}) }
  })
  return [{ name: 'single_select', buttonParamsJson: JSON.stringify({
    title: String(title || 'Seleccionar').slice(0, 24),
    sections: [{ title: String(section || 'OguriCap').slice(0, 60), rows: normalized }]
  }) }]
}

export async function sendInteractiveList(conn, message, { text, footer = 'OguriCap', buttons, banner, mentions = [], enabled = true }) {
  if (!String(text || '').trim()) throw new Error('Text fallback required')
  const quoted = { quoted: message }
  if (enabled && buttons?.length) {
    try {
      const payload = { footer, mentions, interactiveButtons: buttons,
        ...(banner ? { image: banner, caption: text } : { text }) }
      return await conn.sendMessage(message.chat, payload, quoted)
    } catch (error) {
      console.warn('[UI_INTERACTIVE_FALLBACK]', error?.name || typeof error)
    }
  }
  return conn.sendMessage(message.chat, { text, mentions }, quoted)
}

export function buildQuickReplies(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 3) throw new RangeError('Expected 1–3 quick replies')
  const seen = new Set()
  return rows.map(row => {
    const id = String(row.id || '').trim(), label = String(row.title || '').trim()
    if (!id || id.length > 200 || !label || seen.has(id)) throw new Error('Invalid quick reply')
    seen.add(id)
    return { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: label.slice(0, 24), id }) }
  })
}

export function buildLinkButton({ title, url }) {
  const parsed = new URL(url)
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error('Expected a secure link')
  if (!String(title || '').trim()) throw new Error('Expected link title')
  return { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: String(title).trim().slice(0, 24), url: parsed.href }) }
}

export function interactiveEnabled(conn, data = global.db?.data) {
  const jid = conn?.user?.jid || conn?.user?.id
  return data?.settings?.[jid]?.interactiveMenus !== false && conn?.subbotRuntimeConfig?.interactiveMenus !== false
}

// The native carousel helper is not a generic sendMessage payload. Use its actual signature.
// Preloaded buffers avoid unbounded external downloads inside the legacy helper.
export async function sendMediaCarousel(conn, message, { text, cards, enabled = true }) {
  if (!String(text || '').trim() || !Array.isArray(cards) || cards.length < 2 || cards.length > 10)
    throw new Error('Expected a fallback and 2–10 carousel cards')
  const fallback = [text, ...cards.map(card => [card.text, ...card.actions.map(a => a.id)].join('\n'))].join('\n\n')
  if (enabled && typeof conn.sendCarousel === 'function' && cards.every(card => Buffer.isBuffer(card.image) && card.image.length > 0 && card.image.length <= 2 * 1024 * 1024)) {
    try {
      const tuples = cards.map(card => {
        buildQuickReplies(card.actions)
        return [card.text, 'OguriCap', card.image, card.actions.map(a => [a.title, a.id]), null, [], []]
      })
      return await conn.sendCarousel(message.chat, text, 'OguriCap', '', tuples, message, {})
    } catch (error) { console.warn('[UI_CAROUSEL_FALLBACK]', error?.name || typeof error) }
  }
  return conn.sendMessage(message.chat, { text: fallback }, { quoted: message })
}

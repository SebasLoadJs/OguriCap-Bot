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

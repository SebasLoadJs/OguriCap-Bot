// Celestial: shared WhatsApp text components. No transport-specific dependencies.
const clean = value => String(value ?? '').trim()
export function renderCard({ title, body, lines = [], footer, kind = 'default' } = {}) {
  const ornaments = { default: '୨୧', menu: '✦', success: '✓', error: '!', permission: '◇' }
  const symbol = ornaments[kind] || ornaments.default
  return [title && `╭─ ${symbol} *${clean(title)}*\n╰─ ⋆ ─────────`, clean(body),
    lines.filter(Boolean).join('\n'), footer && `> ${clean(footer)}`]
    .filter(Boolean).join('\n\n')
}

export function renderCommandError(reference, prefix = '#') {
  return renderCard({
    kind: 'error', title: 'No pude completar tu solicitud',
    body: 'Ocurrió un problema al ejecutar el comando. Puedes intentarlo nuevamente.',
    lines: [`✧ Referencia: ${reference}`, `✧ Consultar comandos: ${prefix}menu`],
    footer: 'OguriCap · Gracias por tu paciencia.'
  })
}

const permissions = {
  owner: 'Este comando está reservado al propietario del bot.',
  rowner: 'Este comando está reservado a los creadores del bot.',
  premium: 'Este comando requiere acceso premium.',
  group: 'Este comando está disponible dentro de grupos.',
  admin: 'Necesitas ser administrador del grupo.',
  botAdmin: 'El bot necesita permisos de administrador del grupo.'
}

export function renderPermission(type, command) {
  if (!permissions[type]) return null
  return renderCard({ kind: 'permission', title: 'Acceso restringido',
    body: permissions[type], lines: command ? [`✧ Comando: ${clean(command)}`] : [],
    footer: 'OguriCap · Permisos de acceso' })
}

export async function safeReact(message, emoji) {
  try { await message?.react?.(emoji) } catch { /* cosmetic feedback must not fail commands */ }
}

export async function sendCard(conn, message, card) {
  return conn.reply(message.chat, renderCard(card), message)
}

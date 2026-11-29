import { resolvePluginKey, pluginState, setPluginState } from '../src/core/commands/plugin-policy.js'
/**
 * owner-plugins.js — Gestión de plugins desde WhatsApp (solo owner)
 * Comandos: #plugin list | #plugin off <nombre> [mensaje] | #plugin on <nombre>
 */

const handler = async (m, { conn, args, usedPrefix, command, isOwner }) => {
  if (!isOwner) return m.reply(`ꕥ Solo el *owner* puede gestionar plugins.`)

  const sub = args[0]?.toLowerCase()

  // Asegurar estructura en db
  if (!global.db.data.panel) global.db.data.panel = {}
  if (!global.db.data.panel.disabledPlugins) global.db.data.panel.disabledPlugins = {}


  // ── LIST ──────────────────────────────────────────────────────────────────
  if (!sub || sub === 'list') {
    const all = Object.keys(global.plugins || {})
    const dis = all.filter(p => pluginState(global.db.data,p,global.plugins[p]).disabled)
    const en  = all.filter(p => !pluginState(global.db.data,p,global.plugins[p]).disabled)
    return m.reply(
      `*🔌 Plugins (${all.length})*\n\n` +
      `✅ *Activos (${en.length}):*\n${en.map(p => `  • ${p.replace('.js','')}`).join('\n') || '  ninguno'}\n\n` +
      `❌ *Desactivados (${dis.length}):*\n${dis.map(p => `  • ${p.replace('.js','')}`).join('\n') || '  ninguno'}`
    )
  }

  // ── OFF ───────────────────────────────────────────────────────────────────
  if (sub === 'off') {
    const name = args[1]
    if (!name) return m.reply(`ꕥ Uso: ${usedPrefix}plugin off <nombre> [mensaje]`)

    const key = resolvePluginKey(global.plugins,name)
    if (!key) return m.reply(`ꕥ Plugin *${name}* no encontrado.`)

    const msg = args.slice(2).join(' ').trim() || null
    setPluginState(global.db.data,global.plugins,key,true,msg)
    try{if(global.db.write&&await global.db.write()===false)throw Error('write failed')}catch{return m.reply('No se pudo guardar el cambio. Intenta nuevamente.')}

    return m.reply(`❌ Plugin *${key.replace('.js','')}* desactivado.${msg ? `\n> Mensaje: _${msg}_` : ''}`)
  }

  // ── ON ────────────────────────────────────────────────────────────────────
  if (sub === 'on') {
    const name = args[1]
    if (!name) return m.reply(`ꕥ Uso: ${usedPrefix}plugin on <nombre>`)

    const key = resolvePluginKey(global.plugins,name)
    if (!key) return m.reply(`ꕥ Plugin *${name}* no encontrado.`)

    setPluginState(global.db.data,global.plugins,key,false)
    try{if(global.db.write&&await global.db.write()===false)throw Error('write failed')}catch{return m.reply('No se pudo guardar el cambio. Intenta nuevamente.')}

    return m.reply(`✅ Plugin *${key.replace('.js','')}* activado.`)
  }

  return m.reply(`ꕥ Subcomando no reconocido.\nUso: ${usedPrefix}plugin list | off <nombre> [msg] | on <nombre>`)
}

handler.command = ['plugin', 'plugins']
handler.help    = ['plugin list', 'plugin off <nombre> [mensaje]', 'plugin on <nombre>']
handler.tags    = ['owner']
handler.owner   = true

export default handler

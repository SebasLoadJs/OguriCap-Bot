const values = value => Array.isArray(value) ? value : value == null ? [] : [value]
const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()

function accepts(pattern, command) {
  if (pattern instanceof RegExp) return new RegExp(pattern.source, pattern.flags).test(command)
  return typeof pattern === 'string' && pattern === command
}

// Derive discoverable commands from the dispatcher's metadata, not a static menu.
export function buildPublicCommandCatalog(plugins = {}, disabled = {}) {
  const commands = new Map()
  for (const [file, plugin] of Object.entries(plugins)) {
    if (typeof plugin !== 'function' || (disabled[file]!=null?disabled[file].disabled===true:plugin.disabled===true) ||
        plugin.owner || plugin.rowner || plugin.customPrefix) continue
    const tags = values(plugin.tags).filter(x => typeof x === 'string')
    if (tags.some(tag => ['owner', 'nsfw', 'adultos', '+18'].includes(normalize(tag)))) continue
    const patterns = values(plugin.command)
    const names = new Set([...patterns.filter(x => typeof x === 'string'),
      ...values(plugin.help).filter(x => typeof x === 'string').map(x => x.trim().split(/\s+/)[0])])
    for (const name of names) {
      if (!name || !patterns.some(pattern => accepts(pattern, name))) continue
      if (!commands.has(name)) commands.set(name, { name, file, tags,
        group: Boolean(plugin.group), admin: Boolean(plugin.admin),
        botAdmin: Boolean(plugin.botAdmin), premium: Boolean(plugin.premium) })
    }
  }
  return [...commands.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'))
}

export function searchCommands(catalog, query, limit = 10) {
  const term = normalize(query)
  if (!term) return []
  return catalog.filter(item => normalize(item.name).includes(term) ||
    item.tags.some(tag => normalize(tag).includes(term)))
    .sort((a, b) => Number(normalize(b.name) === term) - Number(normalize(a.name) === term) ||
      Number(normalize(b.name).startsWith(term)) - Number(normalize(a.name).startsWith(term)) ||
      a.name.localeCompare(b.name, 'es')).slice(0, limit)
}

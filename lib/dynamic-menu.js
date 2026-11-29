import { buildPublicCommandCatalog } from './command-catalog.js'
import { renderCard } from './oguri-ui.js'
import { buildSelectButton } from './oguri-interactive.js'

const tagMap = {
  economy: 'economia', economia: 'economia', rpg: 'economia', gacha: 'gacha',
  descargas: 'downloads', downloads: 'downloads', downloader: 'downloads',
  rg: 'profile', profile: 'profile', serbot: 'sockets', sockets: 'sockets',
  sticker: 'stickers', stickers: 'stickers', grupo: 'grupo', group: 'grupo',
  nable: 'grupo', anime: 'anime', fun: 'anime', reactions: 'anime'
}
export const PAGE_SIZE = 12

function categoryFor(file, tags) {
  const name = file.split('/').pop().toLowerCase()
  if (/^tools-sticker/.test(name)) return 'stickers'
  for (const [pattern, category] of [
    [/^rpg-/, 'economia'], [/^gacha-/, 'gacha'], [/^downloads-/, 'downloads'],
    [/^profile-/, 'profile'], [/^sockets-/, 'sockets'], [/^group-/, 'grupo'],
    [/^(anime|fun)-/, 'anime']
  ]) if (pattern.test(name)) return category
  return tags.map(tag => tagMap[tag.toLowerCase()]).find(Boolean) || 'utils'
}

export function buildDynamicMenu(plugins, disabled = {}) {
  const groups = new Map()
  for (const item of buildPublicCommandCatalog(plugins, disabled)) {
    if (!groups.has(item.file)) groups.set(item.file, [])
    groups.get(item.file).push(item)
  }
  const categories = {}
  for (const [file, aliases] of groups) {
    const plugin = plugins[file]
    const help = (Array.isArray(plugin.help) ? plugin.help : [plugin.help]).filter(x => typeof x === 'string')
    const preferred = help.map(x => x.trim().split(/\s+/)[0]).find(x => aliases.some(a => a.name === x))
    const primary = aliases.find(a => a.name === preferred) || aliases[0]
    const category = categoryFor(file, primary.tags)
    ;(categories[category] ||= []).push({ ...primary,
      aliases: aliases.map(x => x.name).filter(x => x !== primary.name),
      usage: help.find(x => x.trim().split(/\s+/)[0] === primary.name) || primary.name })
  }
  for (const entries of Object.values(categories)) entries.sort((a,b) => a.name.localeCompare(b.name, 'es'))
  return categories
}

export function renderDynamicHome({ categories, definitions, prefix, botname, version, sender }) {
  const keys = Object.keys(definitions).filter(key => categories[key]?.length)
  const lines = keys.map(key => `✧ *${definitions[key].label}* · ${categories[key].length} grupos de comandos\n   ${prefix}menu ${key}`)
  const text = renderCard({
    title: botname, body: `¡Hola, @${sender}! ♡\nTu aventura comienza aquí.${version ? '\nVersión: ' + version : ''}`,
    lines: [...lines, '', `✧ Buscar: ${prefix}buscarcomando <nombre>`],
    footer: 'OguriCap · Explora a tu ritmo.'
  })
  const buttons = keys.length ? buildSelectButton({ title: 'Explorar categorías', section: 'OguriCap',
    rows: keys.map(key => ({ title: definitions[key].label, description: definitions[key].description, id: `${prefix}menu ${key}` })) }) : []
  return { text, buttons }
}

export function renderDynamicCategory({ entries = [], label, category, prefix, page = 1 }) {
  const total = Math.max(1, Math.ceil(entries.length / PAGE_SIZE))
  const current = Math.min(total, Math.max(1, Number.isSafeInteger(page) ? page : 1))
  const chunk = entries.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const lines = chunk.map(item => {
    const flags = [item.group && 'Grupo', item.admin && 'Admin', item.botAdmin && 'Bot admin', item.premium && 'Premium'].filter(Boolean)
    const aliases = item.aliases.slice(0, 3).map(x => prefix + x).join(' · ')
    return `✧ *${prefix}${item.usage}*${flags.length ? ' · ' + flags.join(' / ') : ''}${aliases ? '\n   ' + aliases : ''}`
  })
  const navigation = []
  if (current > 1) navigation.push(`Anterior: ${prefix}menu ${category} ${current - 1}`)
  if (current < total) navigation.push(`Siguiente: ${prefix}menu ${category} ${current + 1}`)
  return renderCard({ title: `OGURICAP · ${label.toUpperCase()}`, body: `Página ${current}/${total}`,
    lines: lines.length ? [...lines, '', ...navigation] : ['No hay comandos disponibles en esta sección.'],
    footer: `Volver: ${prefix}menu` })
}

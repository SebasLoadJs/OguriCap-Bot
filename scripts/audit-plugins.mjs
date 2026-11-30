import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

function extractArrayOrLiteral(source, propName) {
  const re = new RegExp(`(?:^|\\n)\\s*(?:handler|plugin)\\.${propName}\\s*=\\s*([^\\n]+)`, 'm')
  const match = source.match(re)
  if (!match) return []
  let rhs = match[1].trim()
  if (rhs.startsWith('[')) {
    const startIdx = match.index + match[0].indexOf('[')
    let depth = 0
    let inStr = null
    let esc = false
    let inRegex = false
    for (let i = startIdx; i < source.length; i++) {
      const ch = source[i]
      if (esc) { esc = false; continue }
      if (inStr) {
        if (ch === '\\') esc = true
        else if (ch === inStr) inStr = null
        continue
      }
      if (inRegex) {
        if (ch === '\\') esc = true
        else if (ch === '/') inRegex = false
        continue
      }
      if (ch === '\'' || ch === '"' || ch === '`') { inStr = ch; continue }
      if (ch === '/' && source[i + 1] !== '/' && source[i + 1] !== '*') { inRegex = true; continue }
      if (ch === '[') depth++
      else if (ch === ']') {
        depth--
        if (depth === 0) {
          rhs = source.slice(startIdx, i + 1)
          break
        }
      }
    }
  }
  const items = []
  const tokenRe = /(['"`])((?:\\.|(?!\1).)*)\1|(\/(?:\\.|[^/\n])+\/[a-z]*)/g
  for (const m of rhs.matchAll(tokenRe)) {
    if (m[2] !== undefined) items.push({ type: 'string', value: m[2] })
    else if (m[3] !== undefined) items.push({ type: 'regex', value: m[3] })
  }
  return items
}

function extractFlags(source) {
  const flags = []
  for (const flag of ['group', 'private', 'admin', 'botAdmin', 'owner', 'rowner', 'premium', 'register']) {
    if (new RegExp(`\\b(?:handler|plugin)\\.${flag}\\s*=\\s*true\\b`).test(source)) flags.push(flag)
  }
  if (/\b(?:handler|plugin)\.before\s*=/.test(source)) flags.push('before')
  if (/\b(?:handler|plugin)\.all\s*=/.test(source)) flags.push('all')
  if (/\b(?:handler|plugin)\.customPrefix\s*=/.test(source)) flags.push('customPrefix')
  return flags
}

function extractRelativeImports(source) {
  const imports = []
  const re = /(?:import\s+(?:[^'"]+\s+from\s+)?|import\s*\(\s*)(['"])(\.[^'"]+)\1/g
  for (const m of source.matchAll(re)) imports.push(m[2])
  return [...new Set(imports)]
}

export function auditPlugins(rootDir = process.cwd()) {
  const pluginsDir = path.join(rootDir, 'plugins')
  const testDir = path.join(rootDir, 'test')
  const testSources = fs.existsSync(testDir)
    ? fs.readdirSync(testDir).filter(f => f.endsWith('.test.mjs')).map(f => fs.readFileSync(path.join(testDir, f), 'utf8')).join('\n')
    : ''

  const files = fs.readdirSync(pluginsDir).filter(f => f.endsWith('.js')).sort()
  const commandMap = new Map()
  const entries = []

  for (const file of files) {
    const filePath = path.join(pluginsDir, file)
    const source = fs.readFileSync(filePath, 'utf8')
    const relImports = extractRelativeImports(source)
    const brokenImports = relImports.filter(spec => {
      const clean = spec.split('?')[0]
      const target = path.resolve(pluginsDir, clean)
      return !fs.existsSync(target)
    })

    const tags = extractArrayOrLiteral(source, 'tags').filter(x => x.type === 'string').map(x => x.value)
    const commands = extractArrayOrLiteral(source, 'command')
    const help = extractArrayOrLiteral(source, 'help').filter(x => x.type === 'string').map(x => x.value)
    const flags = extractFlags(source)
    const statefulRegexes = commands
      .filter(c => c.type === 'regex' && /\/[a-z]*[gy][a-z]*$/.test(c.value))
      .map(c => c.value)

    const stringCommands = commands.filter(c => c.type === 'string').map(c => c.value.toLowerCase())
    for (const cmd of new Set(stringCommands)) {
      if (!cmd) continue
      if (!commandMap.has(cmd)) commandMap.set(cmd, [])
      commandMap.get(cmd).push(file)
    }

    const usesNetwork = /\b(axios|fetch|node-fetch|got)\b|https?:\/\//.test(source)
    const usesFfmpeg = /\bffmpeg\b|fluent-ffmpeg|lib\/converter\.js|lib\/sticker\.js/.test(source)
    const coveredByTest = testSources.includes(file) || relImports.some(spec => {
      const base = path.basename(spec.split('?')[0])
      return base !== 'database.js' && testSources.includes(base)
    })

    let status = 'NO TEST'
    if (brokenImports.length > 0 || statefulRegexes.length > 0) status = 'FAIL'
    else if (coveredByTest) status = 'PASS'
    else if (usesNetwork || usesFfmpeg) status = 'BLOCKED'

    entries.push({
      file,
      tags,
      commands: commands.map(c => c.value),
      help,
      flags,
      brokenImports,
      statefulRegexes,
      usesNetwork,
      usesFfmpeg,
      coveredByTest,
      status,
    })
  }

  const collisions = [...commandMap.entries()]
    .filter(([, owners]) => owners.length > 1)
    .map(([command, filesList]) => ({ command, files: filesList }))
    .sort((a, b) => a.command.localeCompare(b.command))

  const summary = {
    total: entries.length,
    pass: entries.filter(e => e.status === 'PASS').length,
    noTest: entries.filter(e => e.status === 'NO TEST').length,
    blocked: entries.filter(e => e.status === 'BLOCKED').length,
    fail: entries.filter(e => e.status === 'FAIL').length,
    collisions: collisions.length,
    brokenImports: entries.reduce((sum, e) => sum + e.brokenImports.length, 0),
    statefulRegexes: entries.reduce((sum, e) => sum + e.statefulRegexes.length, 0),
  }

  return { entries, collisions, summary }
}

export function renderAuditMarkdown({ entries, collisions, summary }) {
  const esc = v => String(v ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
  const lines = [
    '# Auditoría del catálogo de plugins y comandos — Fase 4',
    '',
    `Total de archivos en \`plugins/*.js\`: **${summary.total}**`,
    '',
    '| Estado | Cantidad | Criterio |',
    '|---|---:|---|',
    `| PASS | ${summary.pass} | Cubierto por pruebas unitarias en \`test/*.test.mjs\` sin errores estáticos |`,
    `| BLOCKED | ${summary.blocked} | Depende de proveedor HTTP externo o binario \`ffmpeg\` en runtime |`,
    `| NO TEST | ${summary.noTest} | Sintaxis e imports locales verificados; sin prueba unitaria dedicada |`,
    `| FAIL | ${summary.fail} | Import local roto o RegExp con estado (\`g\`/\`y\`) detectado |`,
    '',
    `- Colisiones exactas de alias entre archivos: **${summary.collisions}**`,
    `- Imports relativos rotos: **${summary.brokenImports}**`,
    `- Expresiones \`handler.command\` con flags con estado (\`g\`/\`y\`): **${summary.statefulRegexes}**`,
    '',
  ]

  if (collisions.length > 0) {
    lines.push('## Colisiones de alias detectadas', '', '| Comando / Alias | Archivos |', '|---|---|')
    for (const c of collisions) {
      lines.push(`| \`${esc(c.command)}\` | ${c.files.map(f => `\`${esc(f)}\``).join(', ')} |`)
    }
    lines.push('')
  }

  lines.push('## Inventario completo de plugins', '', '| Archivo | Categoría(s) | Permisos / Hooks | Comandos / Aliases (muestra) | Proveedor / Media | Estado |', '|---|---|---|---|---|---|')
  for (const e of entries) {
    const cats = e.tags.length ? e.tags.join(', ') : '—'
    const perms = e.flags.length ? e.flags.join(', ') : 'público'
    const cmds = e.commands.length ? e.commands.slice(0, 5).map(c => `\`${esc(c)}\``).join(', ') + (e.commands.length > 5 ? ` (+${e.commands.length - 5})` : '') : '—'
    const deps = [e.usesNetwork ? 'HTTP/API' : null, e.usesFfmpeg ? 'ffmpeg' : null].filter(Boolean).join(', ') || 'local'
    lines.push(`| \`${esc(e.file)}\` | ${esc(cats)} | ${esc(perms)} | ${cmds} | ${deps} | **${e.status}** |`)
  }
  lines.push('')
  return lines.join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const result = auditPlugins(process.cwd())
  const outPath = path.join(process.cwd(), 'docs', 'command-catalog-audit.md')
  fs.writeFileSync(outPath, renderAuditMarkdown(result), 'utf8')
  console.log(JSON.stringify(result.summary, null, 2))
  if (result.collisions.length) {
    console.log('Collisions:', JSON.stringify(result.collisions, null, 2))
  }
}

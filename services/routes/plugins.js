import { resolvePluginKey, pluginState, setPluginState } from '../../src/core/commands/plugin-policy.js'
/**
 * api/routes/plugins.js — GET /api/plugins  |  PATCH /api/plugins/:name
 */
import { json, getJwtAuth } from '../middleware/core.js'

function isAdmin(user) {
  return ['owner', 'admin', 'administrador'].includes(String(user?.rol || '').toLowerCase())
}

export async function handlePlugins({ req, res, url }) {
  const pathname = url.pathname
  const method   = req.method.toUpperCase()

  // ── GET /api/plugins ──────────────────────────────────────────────────────
  if (pathname === '/api/plugins' && method === 'GET') {
    const plugins = global.plugins || {}
    const list = Object.entries(plugins).map(([name,p]) => ({
      name,
      label: p?.label || name.replace(/\.js$/, ''),
      ...pluginState(global.db?.data,name,p),
      tags: Array.isArray(p?.tags) ? p.tags : [],
      help: Array.isArray(p?.help) ? p.help : [],
      description: p?.description || p?.desc || null,
    }))
    return json(res, 200, { plugins: list, total: list.length })
  }

  // ── PATCH /api/plugins/:name ──────────────────────────────────────────────
  const match = pathname.match(/^\/api\/plugins\/(.+)$/)
  if (match && method === 'PATCH') {
    const auth = await getJwtAuth(req)
    if (!auth?.user) return json(res, 401, { error: 'No autorizado' })
    if (!isAdmin(auth.user)) return json(res, 403, { error: 'Sin permisos' })

    let name
    try{name=decodeURIComponent(match[1])}catch{return json(res,400,{error:'Nombre inválido'})}
    const key  = resolvePluginKey(global.plugins,name)
    if (!key) return json(res, 404, { error: `Plugin '${name}' no encontrado` })

    let body = {}
    try {
      const raw = await new Promise((resolve, reject) => {
        let data = ''
        req.on('data', c => data += c)
        req.on('end', () => resolve(data))
        req.on('error', reject)
      })
      body = JSON.parse(raw || '{}')
    } catch { return json(res, 400, { error: 'JSON inválido' }) }

    const { disabled, message } = body
    if (typeof disabled !== 'boolean') return json(res, 400, { error: 'Campo "disabled" requerido (boolean)' })

    if (!global.db?.data) return json(res, 503, { error: 'DB no disponible' })
    const state=setPluginState(global.db.data,global.plugins,key,disabled,message,auth.user.username||'panel')
    try{if(global.db.write&&await global.db.write()===false)throw Error('write failed')}catch{return json(res,503,{error:'No se pudo guardar el cambio'})}
    return json(res,200,{name:key,...state})
  }

  return null // no manejado
}


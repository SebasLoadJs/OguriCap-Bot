/**
 * routes/alerts.js — /api/alerts
 */
import { json, readJson, getJwtAuth, safeString } from '../middleware/core.js'

const isAdmin = (user) => ['owner', 'admin', 'administrador'].includes(safeString(user?.rol || '').toLowerCase())
const RULE_ALLOWED_FIELDS = new Set(['name', 'description', 'metric', 'threshold', 'operator', 'enabled', 'severity', 'cooldown', 'channels'])

export async function handleAlerts({ req, res, url, alertSystem }) {
  const method  = req.method.toUpperCase()
  const { pathname } = url

  if (!pathname.startsWith('/api/alerts')) return null

  const auth = await getJwtAuth(req)
  if (!auth.ok) return json(res, auth.status, { error: auth.error })
  if (!isAdmin(auth.user)) return json(res, 403, { error: 'Permisos insuficientes' })

  // GET /api/alerts — lista todas las alertas
  if (method === 'GET' && pathname === '/api/alerts') {
    try {
      const alerts = alertSystem.getAllAlerts?.() ?? []
      return json(res, 200, { alerts, total: alerts.length })
    } catch (err) {
      return json(res, 500, { error: 'Error obteniendo alertas' })
    }
  }

  // GET /api/alerts/rules — lista todas las reglas
  if (method === 'GET' && pathname === '/api/alerts/rules') {
    try {
      const rules = alertSystem.getRules?.() ?? []
      return json(res, 200, { rules, total: rules.length })
    } catch (err) {
      return json(res, 500, { error: 'Error obteniendo reglas' })
    }
  }

  // POST /api/alerts/rules — crear nueva regla
  if (method === 'POST' && pathname === '/api/alerts/rules') {
    try {
      const body = await readJson(req)
      const rule = alertSystem.createRule?.(body)
      return json(res, 201, { rule })
    } catch (err) {
      if (err?.code === 'LIMIT_BODY') return json(res, 413, { error: 'Solicitud demasiado grande' })
      if (err?.code === 'INVALID_JSON') return json(res, 400, { error: 'JSON inválido' })
      return json(res, 400, { error: 'Error creando regla' })
    }
  }

  // POST /api/alerts/:id/acknowledge
  const ackMatch = pathname.match(/^\/api\/alerts\/([^/]+)\/acknowledge$/)
  if (method === 'POST' && ackMatch) {
    try {
      const alertId = decodeURIComponent(ackMatch[1])
      await alertSystem.acknowledgeAlert?.(alertId, safeString(auth.user?.username || 'panel'))
      return json(res, 200, { ok: true })
    } catch (err) {
      return json(res, 404, { error: 'Alerta no encontrada' })
    }
  }

  // POST /api/alerts/:id/resolve
  const resolveMatch = pathname.match(/^\/api\/alerts\/([^/]+)\/resolve$/)
  if (method === 'POST' && resolveMatch) {
    try {
      const alertId = decodeURIComponent(resolveMatch[1])
      await alertSystem.resolveAlert?.(alertId)
      return json(res, 200, { ok: true })
    } catch (err) {
      return json(res, 404, { error: 'Alerta no encontrada' })
    }
  }

  // PATCH /api/alerts/rules/:id — actualizar regla
  const ruleUpdateMatch = pathname.match(/^\/api\/alerts\/rules\/([^/]+)$/)
  if (method === 'PATCH' && ruleUpdateMatch) {
    try {
      const ruleId = decodeURIComponent(ruleUpdateMatch[1])
      const body  = await readJson(req)
      const rules = alertSystem.rules
      if (!rules?.has?.(ruleId)) return json(res, 404, { error: 'Regla no encontrada' })
      const rule = rules.get(ruleId)
      for (const [k, v] of Object.entries(body || {})) {
        if (RULE_ALLOWED_FIELDS.has(k)) rule[k] = v
      }
      return json(res, 200, { rule })
    } catch (err) {
      if (err?.code === 'LIMIT_BODY') return json(res, 413, { error: 'Solicitud demasiado grande' })
      if (err?.code === 'INVALID_JSON') return json(res, 400, { error: 'JSON inválido' })
      return json(res, 500, { error: 'Error actualizando regla' })
    }
  }

  // POST /api/alerts/rules/:id/suppress
  const suppressMatch = pathname.match(/^\/api\/alerts\/rules\/([^/]+)\/suppress$/)
  if (method === 'POST' && suppressMatch) {
    try {
      const ruleId  = decodeURIComponent(suppressMatch[1])
      const body    = await readJson(req)
      const duration = Math.min(Math.max(Number(body?.duration) || 3600, 1), 86400 * 7)
      alertSystem.suppressRule?.(ruleId, duration)
      return json(res, 200, { ok: true, suppressedFor: duration })
    } catch (err) {
      if (err?.code === 'LIMIT_BODY') return json(res, 413, { error: 'Solicitud demasiado grande' })
      if (err?.code === 'INVALID_JSON') return json(res, 400, { error: 'JSON inválido' })
      return json(res, 404, { error: 'Regla no encontrada' })
    }
  }

  return null
}

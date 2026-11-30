import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import jwt from 'jsonwebtoken'
import { handleAlerts } from '../services/routes/alerts.js'
import { handleResources } from '../services/routes/resources.js'
import { handleBot } from '../services/routes/bot.js'
import { handleBroadcast } from '../services/routes/broadcast.js'
import { handleLogs } from '../services/routes/logs.js'
import { handleGrupos } from '../services/routes/grupos.js'
import { handleSupport } from '../services/routes/support.js'
import { ffmpeg } from '../lib/converter.js'

const oldDb = global.db
const oldSecret = process.env.JWT_SECRET
process.env.JWT_SECRET = 'phase3-unit-test-secret-not-for-prod'

const users = {
  1: { username: 'admin', rol: 'admin', activo: true },
  2: { username: 'member', rol: 'usuario', activo: true },
}
const token = (username) => jwt.sign({ sub: username }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '5m' })
const makeReq = (username, method = 'GET', bodyObj = null) => {
  const req = new EventEmitter()
  req.method = method
  req.headers = username ? { authorization: 'Bearer ' + token(username) } : {}
  if (bodyObj !== null) req._parsedBody = bodyObj
  return req
}
const makeRes = () => ({ statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v }, end(body) { this.body = body ? JSON.parse(body) : null } })

test.beforeEach(() => { global.db = { data: { usuarios: users, logs: [] } } })
test.after(() => {
  global.db = oldDb
  if (oldSecret === undefined) delete process.env.JWT_SECRET
  else process.env.JWT_SECRET = oldSecret
})

test('alerts routes reject anonymous (401) and ordinary users (403)', async () => {
  const alertSystem = { getAllAlerts: () => [], getRules: () => [], createRule: () => ({}), rules: new Map() }
  const endpoints = [
    ['GET', '/api/alerts'],
    ['GET', '/api/alerts/rules'],
    ['POST', '/api/alerts/rules'],
    ['POST', '/api/alerts/a1/acknowledge'],
    ['POST', '/api/alerts/a1/resolve'],
    ['PATCH', '/api/alerts/rules/r1'],
    ['POST', '/api/alerts/rules/r1/suppress'],
  ]
  for (const [method, path] of endpoints) {
    for (const [user, expected] of [[null, 401], ['member', 403]]) {
      const res = makeRes()
      await handleAlerts({ req: makeReq(user, method, {}), res, url: new URL('http://localhost' + path), alertSystem })
      assert.equal(res.statusCode, expected, `${method} ${path} for ${user}`)
    }
  }
})

test('resources routes reject anonymous (401) and ordinary users (403)', async () => {
  const endpoints = [
    ['GET', '/api/resources/stats'],
    ['GET', '/api/resources/history'],
    ['POST', '/api/resources/start'],
    ['POST', '/api/resources/stop'],
    ['PUT', '/api/resources/thresholds'],
    ['GET', '/api/resources/export'],
    ['POST', '/api/resources/clear-history'],
  ]
  for (const [method, path] of endpoints) {
    for (const [user, expected] of [[null, 401], ['member', 403]]) {
      const res = makeRes()
      await handleResources({ req: makeReq(user, method, {}), res, url: new URL('http://localhost' + path) })
      assert.equal(res.statusCode, expected, `${method} ${path} for ${user}`)
    }
  }
})

test('bot global-off-message POST requires admin (403 for member) and logs config requires admin', async () => {
  const resBot = makeRes()
  await handleBot({ req: makeReq('member', 'POST', { message: 'hacked' }), res: resBot, url: new URL('http://localhost/api/bot/global-off-message'), panelDb: {} })
  assert.equal(resBot.statusCode, 403)

  for (const [method, user, expected] of [['GET', null, 401], ['PUT', null, 401], ['PUT', 'member', 403]]) {
    const resLogs = makeRes()
    await handleLogs({ req: makeReq(user, method, {}), res: resLogs, url: new URL('http://localhost/api/logs/config') })
    assert.equal(resLogs.statusCode, expected)
  }
})

test('email preview and verify require admin and escape HTML injection in preview content', async () => {
  for (const [method, path] of [['POST', '/api/email/verify'], ['GET', '/api/email/preview'], ['POST', '/api/email/preview']]) {
    for (const [user, expected] of [[null, 401], ['member', 403]]) {
      const res = makeRes()
      await handleBroadcast({ req: makeReq(user, method, { content: '<script>alert(1)</script>' }), res, url: new URL('http://localhost' + path), panelDb: {} })
      assert.equal(res.statusCode, expected, `${method} ${path} for ${user}`)
    }
  }

  const resAdmin = makeRes()
  await handleBroadcast({
    req: makeReq('admin', 'POST', { subject: 'Test', title: 'Test', content: '<script>alert(1)</script>\nHola' }),
    res: resAdmin,
    url: new URL('http://localhost/api/email/preview'),
    panelDb: {},
  })
  assert.equal(resAdmin.statusCode, 200)
  assert.equal(resAdmin.body.html.includes('<script>'), false)
  assert.equal(resAdmin.body.html.includes('&lt;script&gt;'), true)
})

test('grupos and custom-commands routes enforce auth and admin permissions', async () => {
  for (const path of ['/api/grupos', '/api/grupos/available', '/api/grupos/broadcast-targets', '/api/grupos/stats']) {
    const res = makeRes()
    await handleGrupos({ req: makeReq(null, 'GET'), res, url: new URL('http://localhost' + path), panelDb: { groups: {} } })
    assert.equal(res.statusCode, 401, path)
  }

  const resGroupMut = makeRes()
  await handleGrupos({
    req: makeReq('member', 'POST', { wa_jid: '123@g.us', bot_enabled: false }),
    res: resGroupMut,
    url: new URL('http://localhost/api/grupos'),
    panelDb: { groups: {} },
  })
  assert.equal(resGroupMut.statusCode, 403)

  const resCmd = makeRes()
  await handleSupport({
    req: makeReq('member', 'POST', { name: 'evil', response: 'hi' }),
    res: resCmd,
    url: new URL('http://localhost/api/custom-commands'),
    panelDb: {},
  })
  assert.equal(resCmd.statusCode, 403)
})

test('converter ffmpeg rejects invalid or traversal extensions before spawning', async () => {
  await assert.rejects(ffmpeg(Buffer.from('abc'), [], '../evil', 'mp4'), /invalid.*extension/i)
  await assert.rejects(ffmpeg(Buffer.from('abc'), [], 'mp3', '../evil'), /invalid.*extension/i)
})

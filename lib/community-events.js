import { buildPoll, buildEvent } from './wa-capabilities.js'

export function parsePoll(text) {
  const [question, ...options] = String(text || '').split('|').map(s => s.trim())
  return buildPoll(question, options)
}

// An explicit UTC offset avoids dependence on the host's timezone.
export function parseEvent(text, now = Date.now()) {
  const fields = String(text || '').split('|').map(s => s.trim())
  if (fields.length < 2 || fields.length > 3) throw new Error('Invalid event fields')
  const [name, timestamp, description = ''] = fields
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(Z|[+-]\d{2}:\d{2})$/.exec(timestamp)
  if (!match) throw new Error('Explicit timezone required')
  const [, year, month, day, hour, minute, offset] = match
  const y = Number(year), mo = Number(month), d = Number(day)
  const days = new Date(Date.UTC(y, mo, 0)).getUTCDate()
  if (y < 2020 || mo < 1 || mo > 12 || d < 1 || d > days || Number(hour) > 23 || Number(minute) > 59)
    throw new Error('Invalid calendar date')
  if (offset !== 'Z' && (Number(offset.slice(1,3)) > 14 || Number(offset.slice(4)) > 59 ||
      (Number(offset.slice(1,3)) === 14 && Number(offset.slice(4)) !== 0))) throw new Error('Invalid offset')
  const time = Date.parse(timestamp)
  if (!Number.isFinite(time)) throw new Error('Invalid event time')
  return buildEvent(name, description, Math.floor(time / 1000), now)
}

export function communityEnabled(conn, data = global.db?.data) {
  const jid = conn?.user?.jid || conn?.user?.id
  return data?.settings?.[jid]?.communityEvents !== false && conn?.subbotRuntimeConfig?.communityEvents !== false
}

const DEFAULT_WA_QUERY_TIMEOUT_MS = 60000
const MIN_WA_QUERY_TIMEOUT_MS = 10000
const MAX_WA_QUERY_TIMEOUT_MS = 180000

/**
 * Clamp Baileys query timeout so sockets never wait indefinitely on stalled queries.
 */
export function resolveWaQueryTimeoutMs(value) {
  if (value == null || value === '') return DEFAULT_WA_QUERY_TIMEOUT_MS
  const parsed = Number.parseInt(String(value).trim(), 10)
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_WA_QUERY_TIMEOUT_MS
  if (parsed < MIN_WA_QUERY_TIMEOUT_MS) return MIN_WA_QUERY_TIMEOUT_MS
  if (parsed > MAX_WA_QUERY_TIMEOUT_MS) return MAX_WA_QUERY_TIMEOUT_MS
  return parsed
}

/**
 * Insert or refresh an entry in a TTL Map while bounding total memory size.
 */
export function setBoundedTtlEntry(map, key, value, { maxEntries = 500, ttlMs = 30000, now = Date.now() } = {}) {
  if (!(map instanceof Map)) return map
  for (const [k, entry] of map.entries()) {
    if (entry && typeof entry.ts === 'number' && now - entry.ts >= ttlMs) {
      map.delete(k)
    }
  }
  if (map.has(key)) map.delete(key)
  while (map.size >= Math.max(1, maxEntries)) {
    const oldestKey = map.keys().next().value
    if (oldestKey === undefined) break
    map.delete(oldestKey)
  }
  map.set(key, value)
  return map
}

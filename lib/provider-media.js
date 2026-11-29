import axios from 'axios'
import { fileTypeFromBuffer } from 'file-type'

const MAX_MEDIA = 20 * 1024 * 1024
export class ProviderUnavailable extends Error {
  constructor() { super('No hay un proveedor multimedia disponible'); this.name = 'ProviderUnavailable' }
}

export async function fetchProviderMedia(sources, { client = axios, maxBytes = MAX_MEDIA, timeout = 20000, allowed = ['image/','video/'] } = {}) {
  for (const source of sources) {
    try {
      const url = new URL(source.url)
      if (url.protocol !== 'https:' || url.username || url.password) continue
      const response = await client.get(url.href, { params: source.params, headers: source.headers,
        responseType: 'arraybuffer', timeout, maxContentLength: maxBytes, maxRedirects: 0, proxy: false })
      const buffer = Buffer.from(response.data)
      if (!buffer.length || buffer.length > maxBytes) continue
      const type = await fileTypeFromBuffer(buffer)
      if (type && allowed.some(prefix => type.mime.startsWith(prefix))) return buffer
    } catch { /* do not log URLs, credentials or user input */ }
  }
  throw new ProviderUnavailable()
}

export function melodiaSource(config, route, params = {}) {
  if (!config?.url || !config?.key) return []
  return [{ url: config.url.replace(/\/+$/, '') + route, params: { ...params, apikey: config.key } }]
}

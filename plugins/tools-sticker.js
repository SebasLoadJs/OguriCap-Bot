import { sticker } from '../lib/sticker.js'
import { sendCard, safeReact } from '../lib/oguri-ui.js'
import { isWebpBuffer } from '../lib/sticker-validation.js'

const handler = async (m, { conn, args = [], usedPrefix = '#' }) => {
  const profile = global.db?.data?.users?.[m.sender] || {}
  const pack = profile.text1 || global.packsticker
  const author = profile.text2 || global.packsticker2
  const q = m.quoted || m
  const mime = (q.msg || q).mimetype || q.mediaType || ''
  let result
  if (/^(image|video)\//i.test(mime) && typeof q.download === 'function') {
    if (/^video\//i.test(mime) && Number((q.msg || q).seconds) > 15) {
      return sendCard(conn, m, { title: 'STICKER STUDIO', body: 'El vídeo no puede durar más de 15 segundos.' })
    }
    await safeReact(m, '🕓')
    const buffer = await q.download()
    if (!Buffer.isBuffer(buffer) || !buffer.length || buffer.length > 25 * 1024 * 1024)
      throw new Error('Invalid sticker input')
    const text = args.join(' ')
    const [name, publisher] = text ? text.split(/[•|]/).map(s => s.trim()) : [pack, author]
    result = await sticker(buffer, false, name || pack, publisher || author)
  } else if (args[0] && /^https?:\/\/[^\s]+\.(?:jpe?g|gif|png)(?:\?[^\s]*)?$/i.test(args[0])) {
    await safeReact(m, '🕓')
    result = await sticker(false, args[0], pack, author)
  } else {
    return sendCard(conn, m, { title: 'STICKER STUDIO',
      body: 'Responde a una imagen o vídeo para crear un sticker.',
      lines: [`✧ ${usedPrefix}sticker`, '✧ Vídeo: máximo 15 segundos.'] })
  }
  if (!isWebpBuffer(result) || result.length > 1024 * 1024) throw new Error('Invalid sticker output')
  await conn.sendFile(m.chat, result, 'sticker.webp', '', m)
  await safeReact(m, '✅')
}
handler.help = ['sticker']
handler.tags = ['sticker']
handler.command = ['s', 'sticker']
export default handler

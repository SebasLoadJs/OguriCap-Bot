import { sticker, addExif } from '../lib/sticker.js'
import axios from 'axios'
import { fetchProviderMedia, melodiaSource } from '../lib/provider-media.js'
import { safeReact } from '../lib/oguri-ui.js'
import { isWebpBuffer } from '../lib/sticker-validation.js'

const fetchSticker = text => fetchProviderMedia([
  ...melodiaSource(global.APIs?.MelodyApi, '/imagecreator/brat', { text }),
  { url: 'https://skyzxu-brat.hf.space/brat', params: { text } }
], { allowed: ['image/'] })
const fetchStickerVideo = text => fetchProviderMedia([
  ...melodiaSource(global.APIs?.MelodyApi, '/imagecreator/brat-animated', { text }),
  { url: 'https://skyzxu-brat.hf.space/brat-animated', params: { text } }
], { allowed: ['image/','video/'] })
const handler = async (m, { conn, text = '', args = [], command, usedPrefix = '#' }) => {
try {
let userId = m.sender
let packstickers = global.db.data.users[userId] || {}
let texto1 = packstickers.text1 || global.packsticker
let texto2 = packstickers.text2 || global.packsticker2
switch (command) {
case 'brat': {
text = String(m.quoted?.text || text).trim().slice(0, 300)
if (!text) return conn.sendMessage(m.chat, { text: '❀ Por favor, responde a un mensaje o ingresa un texto para crear el Sticker.' }, { quoted: m })
await safeReact(m, '🕒')
const buffer = await fetchSticker(text)
const stiker = await sticker(buffer, false, texto1, texto2)
if (!isWebpBuffer(stiker)) throw new Error('ꕥ No se pudo generar el sticker.')
await conn.sendFile(m.chat, stiker, 'sticker.webp', '', m)
await safeReact(m, '✔️')
break
}
case 'bratv': {
text = String(m.quoted?.text || text).trim().slice(0, 300)
if (!text) return conn.sendMessage(m.chat, { text: '❀ Por favor, responde a un mensaje o ingresa un texto para crear el Sticker.' }, { quoted: m })
await safeReact(m, '🕒')
const videoBuffer = await fetchStickerVideo(text)
const stickerBuffer = await sticker(videoBuffer, null, texto1, texto2)
await conn.sendMessage(m.chat, { sticker: stickerBuffer }, { quoted: m })
await safeReact(m, '✔️')
break
}
case 'emojimix': {
if (!args[0]) return m.reply(`❀ Ingresa 2 emojis para combinar.\n> Ejemplo: *${usedPrefix + command}* 👻+👀`)
let [emoji1, emoji2] = text.split`+`
await safeReact(m, '🕒')
if (!emoji1?.trim() || !emoji2?.trim() || text.length > 64) return m.reply('✧ Envía dos emojis separados por +.')
const buffer = await fetchProviderMedia(melodiaSource(global.APIs?.MelodyApi, '/tools/emojimix', { emoji1, emoji2 }), { allowed: ['image/'] })
let stiker = await sticker(buffer, false, texto1, texto2)
await conn.sendMessage(m.chat, { sticker: stiker }, { quoted: m })
await safeReact(m, '✔️')
break
}
case 'qc': {
let textFinal = args.join(' ') || m.quoted?.text
if (!textFinal) return conn.reply(m.chat, `❀ Ingresa un texto para crear el sticker.`, m)
let target = m.quoted ? await m.quoted.sender : m.sender
const pp = await conn.profilePictureUrl(target).catch((_) => 'https://telegra.ph/file/24fa902ead26340f3df2c.png')
const nombre = await (async () => global.db?.data?.users?.[target]?.name || (async () => { try { const n = await conn.getName(target); return typeof n === 'string' && n.trim() ? n : target.split('@')[0] } catch { return target.split('@')[0] } })())()
const mentionRegex = new RegExp(`@${target.split('@')[0]}`, 'g')
let frase = textFinal.replace(mentionRegex, '')
if (frase.length > 30) return await safeReact(m, '✖️'), conn.reply(m.chat, `ꕥ El texto no puede tener más de 30 caracteres.`, m)
await safeReact(m, '🕒')
const quoteObj = { type: 'quote', format: 'png', backgroundColor: '#000000', width: 512, height: 768, scale: 2, messages: [{ entities: [], avatar: true, from: { id: 1, name: nombre, photo: { url: pp } }, text: frase, replyMessage: {} }]}
let json
try {
const api = global.APIs.MelodyApi
if (!api?.url || !api?.key) throw new Error('MelodiaAPI no configurada')
json = await axios.post(`${api.url}/imagecreator/quote?apikey=${encodeURIComponent(api.key)}`, quoteObj, { timeout: 25000, maxContentLength: 4 * 1024 * 1024, maxRedirects: 0, headers: { 'Content-Type': 'application/json' } })
json = { data: { result: json.data.result } }
} catch {
json = await axios.post('https://bot.lyo.su/quote/generate', quoteObj, { timeout: 25000, maxContentLength: 4 * 1024 * 1024, maxRedirects: 0, headers: { 'Content-Type': 'application/json' }})
}
const buffer = Buffer.from(json.data.result.image, 'base64')
const stiker = await sticker(buffer, false, texto1, texto2)
if (!isWebpBuffer(stiker)) throw new Error('Invalid sticker')
await conn.sendFile(m.chat, stiker, 'sticker.webp', '', m)
await safeReact(m, '✔️')
break
}
case 'take': case 'robarsticker': case 'wm': {
if (!m.quoted) return m.reply(`❀ Responde a un sticker con el comando *${usedPrefix + command}* seguido del nuevo nombre.\n> Ejemplo: *${usedPrefix + command}* NuevoNombre`)
await safeReact(m, '🕒')
const stickerData = await m.quoted.download()
if (!isWebpBuffer(stickerData) || stickerData.length > 1024 * 1024) return await safeReact(m, '✖️'), m.reply('ꕥ No se pudo descargar el sticker.')
const parts = text.split(/[\u2022|]/).map(p => p.trim())
const nuevoPack = parts[0] || texto1
const nuevoAutor = parts[1] || texto2
const exif = await addExif(stickerData, nuevoPack, nuevoAutor)
await conn.sendMessage(m.chat, { sticker: exif }, { quoted: m })
await safeReact(m, '✔️')
break
}}} catch (e) {
await safeReact(m, '✖️')
throw new Error('Sticker provider or conversion failed')
}}

handler.tags = ['sticker']
handler.help = ['brat', 'bratv', 'emojimix', 'qc', 'take', 'robarsticker', 'wm']
handler.command = ['brat', 'bratv', 'emojimix', 'qc', 'take', 'robarsticker', 'wm']

export default handler

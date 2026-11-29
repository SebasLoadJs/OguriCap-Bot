import { probeStickerPackCodec } from './native-sticker-pack.js'
import { supportsNativeSoundSticker } from './sound-sticker.js'

// Probe the local codec, not the receiving WhatsApp application.
export function inspectWhatsAppCapabilities(proto) {
  const sample = (field, value, verify = decoded => Boolean(decoded)) => {
    try {
      const codec = proto.Message
      const decoded = codec.decode(codec.encode(codec.fromObject({ [field]: value })).finish())[field]
      return Boolean(verify(decoded))
    } catch { return false }
  }
  return {
    nativeFlow: sample('interactiveMessage', { nativeFlowMessage: { buttons: [{ name: 'quick_reply', buttonParamsJson: '{"id":"probe","display_text":"Probe"}' }] } },
      decoded => decoded?.nativeFlowMessage?.buttons?.[0]?.name === 'quick_reply' && decoded.nativeFlowMessage.buttons[0].buttonParamsJson.includes('probe')),
    carousel: sample('interactiveMessage', { carouselMessage: { cards: [{ body: { text: 'probe' } }] } },
      decoded => decoded?.carouselMessage?.cards?.[0]?.body?.text === 'probe'),
    poll: sample('pollCreationMessage', { name: 'test', options: [{ optionName: 'A' }] }),
    event: sample('eventMessage', { name: 'test' }),
    album: sample('albumMessage', { expectedImageCount: 2 }),
    stickerPack: probeStickerPackCodec(proto),
    stickerPackTransport: false,
    nativeSoundSticker: supportsNativeSoundSticker(proto),
    liveDeliveryVerified: false
  }
}

export function buildPoll(name, values, selectableCount = 1) {
  const title = String(name || '').trim()
  const options = Array.isArray(values) ? values.map(v => String(v).trim()) : []
  if (!title || title.length > 200 || options.length < 2 || options.length > 12 ||
      options.some(v => !v || v.length > 100) || new Set(options.map(v => v.toLowerCase())).size !== options.length ||
      !Number.isInteger(selectableCount) || selectableCount < 1 || selectableCount > options.length)
    throw new Error('Invalid poll')
  return { poll: { name: title, values: options, selectableCount } }
}

export function buildEvent(name, description, startTime, now = Date.now()) {
  const title = String(name || '').trim(), detail = String(description || '').trim()
  if (!title || title.length > 100 || detail.length > 1000 || !Number.isSafeInteger(startTime) || startTime * 1000 <= now)
    throw new Error('Invalid event')
  return { event: { name: title, description: detail, startTime } }
}

import * as baileys from 'baileys'
import { supportsNativeSoundSticker } from '../lib/sound-sticker.js'

const nativeSoundSticker = supportsNativeSoundSticker(baileys.proto || baileys.default?.proto)
console.log(JSON.stringify({ nativeSoundSticker, liveDeliveryVerified: false }, null, 2))

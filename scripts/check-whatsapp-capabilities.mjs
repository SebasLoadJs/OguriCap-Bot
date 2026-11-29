import * as baileys from 'baileys'
import { inspectWhatsAppCapabilities } from '../lib/wa-capabilities.js'
console.log(JSON.stringify(inspectWhatsAppCapabilities(baileys.proto || baileys.default?.proto), null, 2))

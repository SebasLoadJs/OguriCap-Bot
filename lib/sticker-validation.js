export function isWebpBuffer(value) {
  return Buffer.isBuffer(value) && value.length >= 12 &&
    value.toString('ascii', 0, 4) === 'RIFF' &&
    value.toString('ascii', 8, 12) === 'WEBP'
}

# Audio stickers — experimental compatibility

The current Baileys pin does not expose the required sound-sticker protobuf fields.
Do not enable a production command or globally override the message encoder.

- `node scripts/check-whatsapp-capabilities.mjs` checks the installed codec locally.
- `lib/sound-sticker.js` produces separate WebP animation and Ogg/Opus media buffers.
- The five-second duration and byte caps are conservative project defaults, not a guarantee of WhatsApp's limits.
- Next gate: verify a compatible adapter with a test account and Android/iOS receiving clients, including groups, quotes, retries, and ordinary messages.
- Only after the gate passes should the public command be enabled. Keep the standard sticker path available.

Research references (implementation is independent):
- https://github.com/coelhobugado/whatsapp-figurinhas-com-som
- https://github.com/raditted/whatsapp-sound-sticker
- https://github.com/WhiskeySockets/Baileys/issues/2932

# Native sticker pack compatibility

The pinned GataNina-Li/Baileys commit 36273665da8fa8a0dd9e6e1fc5488ecd158525f3 defines Message.StickerPackMessage and nested Sticker, including identifiers, names, publisher, media encryption fields, thumbnail fields, and origin. No sticker pack send or upload implementation was found in the inspected lib/Types/Message.d.ts, lib/Utils/messages.js, lib/Utils/messages-media.js or lib/Socket/messages-send.js.

lib/native-sticker-pack.js prepares validated media and a deterministic local metadata descriptor, and probes nested codec fields. It does not create a relay-ready message, encrypt/upload the package, guess the server archive format, send a message, or register a public command. The 20-entry and 6 MiB caps are OguriCap limits, not verified WhatsApp protocol limits.

Before enabling native delivery, verify a compatible upstream implementation or documented wire format, encrypted upload media type and key derivation, archive and thumbnail requirements, actual receiver delivery on supported clients, and failure behavior. Keep ZIP export/import available as the current independent collection-sharing format.

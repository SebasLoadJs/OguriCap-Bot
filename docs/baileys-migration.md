# Evaluación de transporte WhatsApp y migración Baileys — Fase 6 (2026-12-01)

## 1. Inventario real de exports utilizados

- `index.js`: `proto`, `DisconnectReason`, `useMultiFileAuthState`, `MessageRetryMap`, `fetchLatestBaileysVersion`, `makeCacheableSignalKeyStore`, `jidNormalizedUser` (vía `normalizeBaileysModule` desde `src/adapters/whatsapp/module-contract.js`), más `makeWASocket` vía `lib/simple.js`.
- `handler.js`: `proto`, `areJidsSameUser`.
- `lib/store.js`: `initAuthCreds`, `BufferJSON`, `proto` (ahora vía `normalizeBaileysModule`).
- `lib/simple.js`: `makeWASocket`, `proto`, `downloadContentFromMessage`, `generateWAMessage`, `generateForwardMessageContent`, `generateWAMessageFromContent`, `extractMessageContent`, `prepareWAMessageMedia`, `getAggregateVotesInPollMessage`, `jidNormalizedUser`, `jidDecode`, `areJidsSameUser`, `delay`, `DisconnectReason`.
- `plugins/sockets-serbot.js`: `useMultiFileAuthState`, `DisconnectReason`, `makeCacheableSignalKeyStore`, `fetchLatestBaileysVersion`, `proto`, `generateWAMessageFromContent`.
- `lib/patch-jimp-runtime.js`: requiere `baileys/lib/Utils/messages-media` para fallback de miniaturas cuando `jimp` varía de firma.

## 2. Matriz comparativa de candidatos y upstream

| Criterio | Actual: `GataNina-Li/Baileys` | Candidato: `Yudzxml/Baileys` | Upstream: `WhiskeySockets/Baileys` |
|---|---|---|---|
| Referencia / commit | `36273665da8fa8a0dd9e6e1fc5488ecd158525f3` (7.0.5) | `68cd37932048a0b1ebf70d6f05fd84326b7d1d7e` (7.7.0) | Rama `master` |
| Licencia (GitHub API) | `MIT` | `MIT` | `MIT` |
| Último push observado | `2026-03-09T20:24:01Z` | `2026-11-29T15:50:39Z` | `2026-11-30T19:44:55Z` |
| Issues abiertos (GitHub API) | `6` | `0` | `349` |
| Formato de módulo | CommonJS + namespace `default` | ESM (`exports` nombrados + `default makeWASocket`) | ESM / TS moderno |
| Pairing 8 caracteres | Sí (`ABCD1234` por defecto en fork si no se especifica) | Sí (`requestPairingCode(phoneNumber, customPairingCode)` de 8 caracteres) | Sí (`requestPairingCode`) |
| `check-baileys-candidate.mjs` | `missing: []`, `stickerPack: true`, `nativeFlow: true`, `soundSticker: []` | Probado en histórico offline; requiere adaptador ESM (`normalizeBaileysModule`) | Requiere validar `nativeFlow` / helpers del fork |
| Riesgo de dependencias / nativos | `9` high / `12` moderate en árbol prod actual; `patch-jimp-runtime.js` acoplado a `lib/Utils/messages-media` | Incluye `whatsapp-rust-bridge` nativo (requiere verificación de prebuilds por plataforma Linux/Termux/macOS/Windows) | Requiere adaptar utilidades interactivas/stickers personalizadas del bot |
| Prueba live con cuenta desechable | **Pendiente** (`livePairingVerified: false`, `liveDeliveryVerified: false`) | **Pendiente** (sin cuenta desechable ni prueba en vivo) | **Pendiente** |

## 3. Evidencia ejecutada en Fase 6

- `node scripts/check-baileys-candidate.mjs .` sobre `GataNina-Li/Baileys#36273665`:
  - `exports.missing`: `[]` (`legacyDefaultNamespace: true`, `modernNamedExports: true`, `legacySocket: false`)
  - `codec`: `stickerPack: true`, `nativeFlow: true`, `soundSticker: []`
  - `livePairingVerified: false`, `liveDeliveryVerified: false`, `sessionMigrationVerified: false`
- Adaptador `normalizeBaileysModule` conectado en `lib/store.js` e `index.js` para eliminar el acoplamiento rígido a `(await import('baileys')).default`.

## 4. Decisión técnica

**DECISIÓN: CONSERVAR `GataNina-Li/Baileys@36273665da8fa8a0dd9e6e1fc5488ecd158525f3` y POSPONER la migración.**

Motivos objetivos:
1. No existe una cuenta desechable autorizada ni entorno live en esta sesión para validar el gate obligatorio (QR, pairing personalizado de 8 caracteres, reconexiones, JID/LID, grupos, stickers/packs, botones interactivos y reproducción de audio en clientes reales).
2. `Yudzxml/Baileys` introduce dependencias nativas (`whatsapp-rust-bridge`) cuyo soporte multiplataforma (especialmente Termux/arm64 y Linux) debe probarse antes de reemplazar el lockfile.
3. La conexión de `normalizeBaileysModule` en `lib/store.js` e `index.js` deja preparada la compatibilidad ESM sin arriesgar la estabilidad del transporte actual.

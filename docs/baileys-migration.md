# Migración de transporte WhatsApp a `baileys@7.0.0-rc14` — Fase 6 (2026-12-01)

## 1. Inventario real de exports utilizados (ESM directo sin adaptadores runtime)

- [`index.js`](file:///home/OguriCap-Bot-dev/index.js): `proto`, `DisconnectReason`, `useMultiFileAuthState`, `fetchLatestBaileysVersion`, `makeCacheableSignalKeyStore`, `jidNormalizedUser` (imports nombrados directos desde `'baileys'`), más `makeWASocket` vía `lib/simple.js`. Eliminados `normalizeBaileysModule`, `MessageRetryMap` y `import './lib/patch-jimp-runtime.js'`.
- [`handler.js`](file:///home/OguriCap-Bot-dev/handler.js): `proto`, `areJidsSameUser` (import nombrado directo).
- [`lib/store.js`](file:///home/OguriCap-Bot-dev/lib/store.js): `initAuthCreds`, `BufferJSON`, `proto` (import nombrado directo).
- [`lib/simple.js`](file:///home/OguriCap-Bot-dev/lib/simple.js): `makeWASocket`, `proto`, `downloadContentFromMessage`, `generateWAMessage`, `generateForwardMessageContent`, `generateWAMessageFromContent`, `extractMessageContent`, `prepareWAMessageMedia`, `getAggregateVotesInPollMessage`, `jidNormalizedUser`, `jidDecode`, `areJidsSameUser`, `delay`, `DisconnectReason` (sin fallback `baileys.default` / `makeWALegacySocket`).
- [`plugins/sockets-serbot.js`](file:///home/OguriCap-Bot-dev/plugins/sockets-serbot.js): `proto`, `generateWAMessageFromContent`, `useMultiFileAuthState`, `DisconnectReason`, `makeCacheableSignalKeyStore`, `fetchLatestBaileysVersion`.
- [`plugins/_allfake.js`](file:///home/OguriCap-Bot-dev/plugins/_allfake.js), [`plugins/_infomessage.js`](file:///home/OguriCap-Bot-dev/plugins/_infomessage.js), [`plugins/_templateResponse.js`](file:///home/OguriCap-Bot-dev/plugins/_templateResponse.js), [`plugins/tools-tenor.js`](file:///home/OguriCap-Bot-dev/plugins/tools-tenor.js): migrados a imports nombrados directos desde `'baileys'`; en [`plugins/downloads-pinterest.js`](file:///home/OguriCap-Bot-dev/plugins/downloads-pinterest.js) se removió el import no utilizado.
- **`lib/patch-jimp-runtime.js` eliminado:** removido el parche legacy acoplado a rutas internas CJS de `baileys/lib/Utils/messages-media`.

## 2. Matriz comparativa

| Criterio | Anterior: `GataNina-Li/Baileys` (`36273665`) | Evaluado: `Yudzxml/Baileys` (`68cd3793`) | Adoptado: oficial `baileys@7.0.0-rc14` (`WhiskeySockets/Baileys`) |
|---|---|---|---|
| Origen / referencia | Fork Git SHA `36273665da8fa8a0dd9e6e1fc5488ecd158525f3` | Fork Git SHA `68cd37932048a0b1ebf70d6f05fd84326b7d1d7e` | Paquete oficial npm fijado exactamente a `"7.0.0-rc14"` |
| Licencia | `MIT` | `MIT` | `MIT` |
| Formato de módulo | CommonJS + namespace `default` | ESM (`exports` nombrados + `default makeWASocket`) | ESM puro (`"type": "module"`, exports nombrados + `default makeWASocket`) |
| Pairing 8 caracteres | Sí (`ABCD1234` por defecto en fork) | Sí | Sí, nativo en `requestPairingCode(phoneNumber, customPairingCode)` |
| Compilación / scripts en install | Requería `allowScripts` y compilación Git | Nativos Rust por plataforma | Rust + WASM (`whatsapp-rust-bridge@0.5.5`), sin `allowScripts` |
| `npm audit --omit=dev` | `9` high / `12` moderate | N/D | `6` high / `12` moderate / `0` critical (`total: 18`) |
| `npm audit` (completo) | N/D | N/D | `7` high / `14` moderate / `0` critical (`total: 21`) |
| Prueba live con cuenta desechable | `false` | `false` | **Pendiente (release gate obligatorio antes de `main`/producción)** |

## 3. Evidencia ejecutada tras la migración

- `node scripts/check-whatsapp-capabilities.mjs`: `nativeFlow: true`, `carousel: true`, `poll: true`, `event: true`, `album: true`, `stickerPack: true`, `stickerPackTransport: false`, `nativeSoundSticker: false`, `liveDeliveryVerified: false`.
- `node scripts/check-baileys-candidate.mjs .`:
  - `exports.missing`: `[]` (`legacyDefaultNamespace: false`, `modernNamedExports: true`, `legacySocket: false`)
  - `codec`: `stickerPack: true`, `nativeFlow: true`, `soundSticker: []`
  - `livePairingVerified: false`, `liveDeliveryVerified: false`, `sessionMigrationVerified: false`
- `node scripts/dependency-audit.mjs check .`: `Lockfile manifest consistency verified` (regla actualizada en [`scripts/dependency-audit.mjs`](file:///home/OguriCap-Bot-dev/scripts/dependency-audit.mjs) para exigir semver exacto fijado o SHA Git de 40 caracteres).
- `npm test`: **348 pruebas en 45 suites (346 aprobadas, 0 fallidas, 2 omitidas por falta de `ffmpeg` en el host)** — verificado tras actualizar [`test/dependency-audit.test.mjs`](file:///home/OguriCap-Bot-dev/test/dependency-audit.test.mjs).

## 4. Decisión y release gate pendiente

**DECISIÓN APLICADA EN `dev`: MIGRADO A `baileys@7.0.0-rc14` CON IMPORTS ESM DIRECTOS.**

- Se conserva [`src/adapters/whatsapp/module-contract.js`](file:///home/OguriCap-Bot-dev/src/adapters/whatsapp/module-contract.js) únicamente para las herramientas de diagnóstico y pruebas de contrato ([`scripts/check-baileys-candidate.mjs`](file:///home/OguriCap-Bot-dev/scripts/check-baileys-candidate.mjs) y [`test/baileys-candidate.test.mjs`](file:///home/OguriCap-Bot-dev/test/baileys-candidate.test.mjs)); ningún módulo de runtime llama a `normalizeBaileysModule`.
- **Gate live obligatorio antes de promover a `main` / producción:** validar en un dispositivo/cuenta desechable autorizada el enlace por QR, el pairing code personalizado de 8 caracteres, reconexiones, resolución JID/LID, grupos/comunidades/canales, envío real de stickers/packs y botones/mensajes interactivos.

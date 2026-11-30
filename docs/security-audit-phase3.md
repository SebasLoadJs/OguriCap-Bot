# Auditoría de seguridad, datos y dependencias — Fase 3 (2026-11-30)

## 1. Hallazgos de rutas HTTP, autorización y entradas

| Severidad | Área / Ruta | Hallazgo | Estado | Mitigación verificada |
|---|---|---|---|---|
| **P0** | `services/routes/alerts.js` (`/api/alerts*`) | Todos los endpoints (lectura, creación/edición de reglas, supresión, acknowledge/resolve) carecían de JWT y rol admin; `readBody` sin límite de tamaño y `Object.assign(rule, body)` sin lista blanca | **FIXED** | `getJwtAuth` + `isAdmin`, `readJson` acotado (`413`), lista blanca `RULE_ALLOWED_FIELDS` y tests en `test/security-phase3.test.mjs` |
| **P0** | `services/routes/resources.js` (`/api/resources/*`) | `stats`, `history`, `start` y `stop` sin autenticación; `thresholds`, `export` y `clear-history` sin rol admin | **FIXED** | `getJwtAuth` + `isAdmin` en los 7 endpoints y tests `401`/`403` |
| **P0** | `services/routes/broadcast.js` (`/api/email/preview`, `/api/email/verify`) | Sin autenticación ni rol admin; `POST /api/email/preview` interpolaba HTML sin escapar (`<script>`) | **FIXED** | `getJwtAuth` + `isAdmin` y escape HTML de `content` antes de `<br />` |
| **P1** | `services/routes/grupos.js` (`/api/grupos*`) | Lecturas públicas exponían JIDs/comunidades y mutaciones (`POST /api/grupos`, `sync`, `toggle`, `PATCH /:jid`) aceptaban usuarios no admin con `Object.assign` | **FIXED** | `getJwtAuth` en lecturas, `isAdmin` en mutaciones/targets y `GROUP_ALLOWED_FIELDS` |
| **P1** | `services/routes/bot.js` (`POST /api/bot/global-off-message`) | Cualquier usuario autenticado podía cambiar el mensaje global de bot apagado | **FIXED** | Exige `isAdmin(auth.user)` (`403` para usuarios ordinarios) |
| **P1** | `services/routes/logs.js` (`/api/logs/config`) | `GET`/`PUT /api/logs/config` carecía de autenticación y rol admin | **FIXED** | `getJwtAuth` + `isAdmin` en `PUT` |
| **P1** | `services/routes/support.js` (`/api/custom-commands*`) | `POST /api/custom-commands` y `/test` permitían a usuarios no admin definir comandos personalizados | **FIXED** | Exige `isAdmin(auth.user)` |
| **P1** | `lib/converter.js` (`ffmpeg`) | `ext`/`ext2` sin validar permitían recorrido de ruta en `./tmp`; `spawn('ffmpeg')` sin `-nostdin -protocol_whitelist file,pipe` ni timeout | **FIXED** | `safeMediaExt` (`^[a-z0-9]{1,10}$`), `-nostdin -protocol_whitelist file,pipe` y timeout de `60s` |
| **P2** | `services/routes/aportes.js` (`GET /api/aportes/stream`), `services/routes/system.js` (`POST /api/ai/test-command`) | Endpoints heredados SSE/stub sin JWT en esta ronda | **MITIGATED / DOCUMENTED** | `GET /api/aportes/stream` solo emite eventos públicos de cola si se mantiene compatibilidad con `EventSource`; pendiente validar contrato de frontend antes de cerrar |

## 2. Persistencia e integración PostgreSQL

- **Integración real ejecutada (base efímera aislada `oguricap_phase3_ephemeral`, eliminada al finalizar):** `Database.init()` (bootstrap de esquema completo), escrituras concurrentes `Promise.all([db.write(), db.savePanel()])`, `Database.close()`, reinicialización y lectura verificada (`PG_REAL_INTEGRATION_OK`).
- **Tests unitarios existentes verificados:** `database-persistence.test.mjs` (rollback transaccional y serialización de escrituras), `plugin-persistence.test.mjs`, `economy-engine.test.mjs`, `premium-engine.test.mjs`, `crypto-pii.test.mjs` y `shutdown-coordinator.test.mjs`.

## 3. Auditoría de dependencias (`npm audit` y lockfiles)

- Consistencia de lockfiles verificada con `node scripts/dependency-audit.mjs check .` y `check frontend-next` (`exit 0`).
- **Bot (raíz, producción):** `0` críticas, `9` altas (`Baileys` fijado por SHA, `ip-address`, `minimatch`, `music-metadata`, `node-fzf`, `nodemailer`, `protobufjs`, `redstar`, `yt-search`), `12` moderadas.
- **Panel (`frontend-next`, producción):** `1` crítica (`next@14.2.35`, requiere salto mayor a Next 16), `2` altas (`postcss`, `serialize-javascript`), `4` moderadas (`@ducanh2912/next-pwa`, `@rollup/plugin-terser`, `workbox-build`, `workbox-webpack-plugin`).
- **Bloqueante de release:** permanecen advisories altos/críticos que requieren evaluación de compatibilidad mayor (`Next.js` y `Baileys` / transitivas); no se aplicó `npm audit fix --force`.

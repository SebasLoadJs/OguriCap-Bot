# Stability repair log — 2026-11-29

Baseline CI 308 passed, panel successful. Isolated candidate Yudzxml import/codec and dependency audit passed (zero advisories at resolution time); current Gata isolated import failed on missing Jimp and audit reported 3 high / 2 moderate. Add Jimp to both isolated jobs for a fairer import comparison. Production dependency unchanged. Whole-project dependency audit remains unresolved.

Verified code defects corrected in this patch:
- Anti-private allowlist returned from the entire handler rather than exempting the sender.
- Private command regex matched any substring including arguments; replaced with exact names. Explicitly allow private sticker-library/catalog operations, premium and informational commands. Other group-oriented commands remain restricted; anti-private configuration remains an independent gate.
- Optional queue polled in a detached interval without waiting. FIFO bounded per socket for non-premium users (100 waiting, 30 seconds wait timeout); always release in finally. Premium bypass unchanged. Does not cancel a hung active command.
- Stateful command RegExp reused; disabled command detection assumed one-character prefix, literal commands as strings not supported. Shared stateless matcher and parser.
- Invalid user/chat/settings primitive records could throw and skip defaults. Null/array/primitive records repaired to default records; finite numeric checks.
- Synchronous pushMessage exceptions could skip the batch. Detached metadata update is isolated.
- Plugin loader errors were directed to silent socket logger; now visible locally. Reload handles file removal between exists/read.

Regression tests target these behaviors. Not a proof of full runtime correctness: live WhatsApp, real PostgreSQL, all providers, full plugin imports/startup, remaining reload races, command collisions, state/persistence and dependency security still need verification. No new product features in this phase.


## Connection and registry repair

Previous CI 313/313. Both isolated imports succeeded after adding Jimp 1.6.0; security failed (Gata 34, Yudzxml 30 advisories). Jimp 1.6.0 introduced vulnerable transitives; retest with 1.7.0 as in production lock. No migration yet.

Plugin registry now loads sorted stable files, serializes reloads, retains last good exports on error, skips symlinks and surfaces errors. Persisted disabled state is checked on every dispatch; panel and owner use same store and reject ambiguous partial names. Existing DB writes can fail after memory state changed (rollback not implemented). Main connection updates avoid QR early return and invalidate stale async work; reconnect requests serialized and stale sockets rejected. Initial duplicate credentials listener removed when final handler attaches. Subbot pairing failures are handled, plain-text fallback includes actual code, codes no longer printed in logs, reconnect resets pairing request guard. Channel following runs outside connection transition. No live connection test yet; startup event capture before handler registration, full listener lifecycle, subbot auth timers and shutdown remain pending.

Follow-up review: initialization uses the canonical module URL to avoid duplicating already-imported plugins; only hot reloads use unique query versions. Duplicate close events share the same revision so they do not cancel the existing reconnect; a terminal reason on the latest event still blocks it. Explicit enable state survives restart and is honored by catalog and dispatcher. Added regressions for these cases.


## Persistence follow-up

Baseline 316 tests passed. Plugin policy updates from WhatsApp and the panel now share a serialized write helper; missing/failed writes are rejected and the previous in-memory policy is restored, including legacy entries. The PATCH body is bounded to 8 KiB and rejects invalid JSON types. This is not database-wide isolation: unrelated background writes and an uncertain commit outcome after network failure still need real PostgreSQL testing. No credentials, sessions or dependency changes.


## Fase -1, Fase 0 y Fase 1 — 2026-11-30

### Fase -1: Preparación de Agent Skills (`VALIDADO` en Antigravity CLI)
- Skills aplicadas: `using-superpowers`, `search-first`, `verification-before-completion`.
- Entorno activo: Antigravity CLI (`agy 1.5.20`), Linux `x86_64`, Node `v24.22.3`, npm `11.19.1`, `npx skills@1.9.1` (`codex-cli 0.172.0` presente; `gemini` CLI no instalado en este host).
- Instaladas en alcance de proyecto (`.agents/skills/` + `skills-lock.json`) las 17 skills (`using-superpowers` + 16 seleccionadas) fijadas por SHA de `obra/superpowers`, `wshobson/agents`, `affaan-m/ECC`, `supabase/agent-skills` y `vercel-labs/agent-skills`. Documentado en `AGENTS.md` y `docs/agent-skills.md`.

### Fase 0: Baseline y CI (`VALIDADO` localmente con límites documentados)
- Skills aplicadas: `systematic-debugging`, `search-first`, `verification-before-completion`.
- Estado inicial comparado contra handoff: `SebasLoadJs/OguriCap-Bot` rama `dev` en `358637d5db826a29cf4ff33051ddf8cdcee078d1` (59 commits por delante de `origin/main`, 0 por detrás).
- GitHub Actions CI run `46335210922` sobre `358637d5`: `Bot (syntax + tests)` y `Panel (typecheck + build)` ambos `success`.
- Estado de commit Vercel sobre `358637d5`: `failure` (`dpl_61xCPa5NyLorRmawoK2Ux41J95sE`). Pendiente de inspección con cuenta Vercel autenticada (no hay credenciales Vercel en este host; observación inicial: `vercel.json` ejecuta `npm install --no-audit --no-fund` sin `--legacy-peer-deps`, a diferencia de `.github/workflows/ci.yml`).
- Verificación local en `/home/OguriCap-Bot-dev`:
  - `npm ci --legacy-peer-deps --allow-git=all --no-audit --no-fund`: exit `0` (998 paquetes).
  - Chequeo de sintaxis (`node --check` sobre todos los `.js`/`.mjs`/`.cjs` fuera de `frontend-next/`): exit `0` (`SYNTAX_OK`).
  - `node scripts/check-whatsapp-capabilities.mjs`: exit `0` (`nativeFlow/carousel/poll/event/album/stickerPack: true`, `stickerPackTransport/nativeSoundSticker/liveDeliveryVerified: false`).
  - `npm test` (baseline previo a ediciones): exit `0`, 326 pruebas (324 aprobadas, 0 fallidas, 2 omitidas por ausencia de `ffmpeg` en el host).
  - `frontend-next`: `npm install --legacy-peer-deps --no-audit --no-fund` exit `0`, `npx tsc --noEmit` + `npm run build` exit `0` (31/31 páginas estáticas generadas; 4 advertencias `react-hooks/exhaustive-deps` preexistentes).

### Fase 1: Auditoría y reparación de bloqueos de sesión, arranque y ciclo de subbots (`VALIDADO` con pruebas sintéticas)
- Skills aplicadas: `systematic-debugging`, `test-driven-development`, `nodejs-backend-patterns`, `requesting-code-review`, `verification-before-completion`.
- Defectos reproducidos y corregidos:
  1. **Borrado seguro de subbots y protección de ruta/symlinks (`services/lib/subbot-helpers.js`, `plugins/sockets-serbot.js`):** `deleteSubbotByCode` no validaba contención dentro de `getJadiRoot()`, seguía symlinks con `statSync` en huérfanos, omitía `record` al invocar `findConnBySubbotCode(realCode)` y eliminaba carpetas antes de esperar el drenaje de credenciales/socket activo. Se añadió `resolveSafeSubbotPath`, verificación con `lstatSync`, chequeo de leases sobre todas las rutas candidatas y espera de `sock.disposeSubbotSession()` (que resuelve tras drenar `credsTail` y liberar el lease) antes de `fs.rmSync`.
  2. **Limpieza ante fallos de reemplazo o falta de número en pairing (`plugins/sockets-serbot.js`):** en `creloadHandler(true)`, un fallo de `makeWASocket` dejaba `terminal=false`, `maintenanceTimer` activo y el lease retenido; y un fallo por `!pairingNumber` resolvía sin liberar recursos/lease. Se envolvió el reemplazo en `try/catch` con `disposeStartup()`, y se aseguró la liberación limpia en `!pairingNumber` preservando el error específico.
  3. **Actualizaciones tardías de QR/pairing tras conectar o eliminar (`lib/subbot-lifecycle.js`, `services/routes/subbots.js`, `index.js`):** `onUpdate`/`.then(...)` podían reescribir `qr_data`/`pairingCode` o re-emitir eventos después de conectar o borrar un subbot; `GET /api/subbots/:code/qr` podía servir un QR residual en estado activo; y `requestMainPairingCodeNow` podía emitir código si el bot principal ya había pasado a conectado/desconectado. Se añadió `shouldAcceptSubbotAuthUpdate` y guardas correspondientes.
- Verificación tras la última edición:
  - `node --check`: exit `0` (`SYNTAX_OK`).
  - `npm test`: exit `0`, **328 pruebas en 45 suites (326 aprobadas, 0 fallidas, 2 omitidas por falta de `ffmpeg`)**, incluyendo nuevas regresiones TDD en `test/subbot-lifecycle.test.mjs`.
- Límite conocido documentado: `subbotSessionLeases` es por diseño un bloqueo dentro de un único proceso Node (`process-local`). No protege múltiples procesos compartiendo el mismo directorio `Sessions/SubBot` sin bloqueo entre procesos o prohibición operativa de multi-instancia sobre el mismo directorio.

### Fase 2: Cierre ordenado y ciclo de vida (`VALIDADO` en pruebas unitarias; pendiente prueba de señal en proceso/contenedor vivo)
- Skills aplicadas: `nodejs-backend-patterns`, `modern-javascript-patterns`, `test-driven-development`, `systematic-debugging`, `verification-before-completion`.
- Cambios implementados:
  1. **Coordinador de cierre acotado e idempotente (`src/bootstrap/shutdown.js`):** ejecuta fases en orden (`gate` → `timers` → `sockets` → `http` → `database`), respeta timeout configurable por `SHUTDOWN_TIMEOUT_MS` (rango `1000..120000` ms, por defecto `15000` ms), sanitiza logs de error y devuelve código `1` ante fallos o timeout.
  2. **Bloqueo de nuevo trabajo y drenaje de temporizadores/servidores (`index.js`, `handler.js`, `services/api.js`, `services/real-time-data.js`):** `global.__oguriShuttingDown` bloquea nuevos mensajes, recargas, reconexiones, watchdog y escrituras HTTP (`503`); se eliminaron los `process.on('SIGINT'/'SIGTERM')` con `process.exit(0)` inmediato de `services/real-time-data.js`; `stopPanelApi()` limpia timers periódicos, detiene monitor de recursos/cron activos y cierra Socket.IO y el servidor HTTP.
  3. **Cierre limpio de sockets y base de datos (`lib/subbot-lifecycle.js`, `plugins/sockets-serbot.js`, `lib/database.js`):** `subbotShutdownRegistry` drena escrituras de credenciales y cierra sockets principales/subbots sin ejecutar `logout()` (preservando las sesiones); `Database.close()` vacía escrituras debounced pendientes, espera la cola de escritura y cierra el pool PostgreSQL de forma idempotente.
- Verificación tras la última edición:
  - `node --check src/bootstrap/shutdown.js` y chequeo de sintaxis de todo el repo JS: exit `0` (`SYNTAX_OK`).
  - `npm test`: exit `0`, **335 pruebas en 45 suites (333 aprobadas, 0 fallidas, 2 omitidas por falta de `ffmpeg`)**, incluyendo 7 nuevas pruebas en `test/shutdown-coordinator.test.mjs`.
- Pendiente de integración: prueba de reinicio real con proceso/contenedor y PostgreSQL real con sesión preservada (Fase 8 / entorno con DB y contenedor).

### Fase 3: Seguridad, datos y dependencias (`VALIDADO` en rutas/entradas y PostgreSQL efímero; bloqueantes de dependencias documentados)
- Skills aplicadas: `security-review`, `auth-implementation-patterns`, `supabase-postgres-best-practices`, `dependency-upgrade`, `test-driven-development`, `verification-before-completion`.
- Correcciones de autorización y validación implementadas:
  1. `services/routes/alerts.js`: autenticación JWT + rol admin en todas las rutas `/api/alerts*`, reemplazo de `readBody` sin límite por `readJson` (`413`), y lista blanca `RULE_ALLOWED_FIELDS`.
  2. `services/routes/resources.js`: autenticación JWT + rol admin en los 7 endpoints (`/api/resources/stats`, `history`, `start`, `stop`, `thresholds`, `export`, `clear-history`).
  3. `services/routes/broadcast.js`: autenticación JWT + rol admin en `/api/email/verify` y `/api/email/preview` (`GET`/`POST`), y escape HTML en el contenido previsualizado.
  4. `services/routes/bot.js`, `services/routes/logs.js`, `services/routes/grupos.js`, `services/routes/support.js`: rol admin en `POST /api/bot/global-off-message`, `PUT /api/logs/config`, mutaciones `/api/grupos*` (con `GROUP_ALLOWED_FIELDS`) y `/api/custom-commands*`; autenticación JWT en lecturas `/api/grupos*`.
  5. `lib/converter.js`: validación estricta de extensiones (`^[a-z0-9]{1,10}$`), flags `-nostdin -protocol_whitelist file,pipe` y timeout de `60s` para `ffmpeg`.
- Verificación tras la última edición:
  - `node --check`: exit `0` (`SYNTAX_OK`).
  - `npm test`: exit `0`, **341 pruebas en 45 suites (339 aprobadas, 0 fallidas, 2 omitidas por falta de `ffmpeg`)**, incluyendo 6 regresiones en `test/security-phase3.test.mjs`.
  - PostgreSQL real efímero (`oguricap_phase3_ephemeral`, eliminado al finalizar): `Database.init()`, `write()`/`savePanel()` concurrentes, `Database.close()` y recarga verificados (`PG_REAL_INTEGRATION_OK`).
  - Auditoría lockfiles (`scripts/dependency-audit.mjs`): consistencia OK; producción raíz `0 critical / 9 high / 12 moderate`; producción panel `1 critical / 2 high / 4 moderate` (documentado en `docs/security-audit-phase3.md` como bloqueante de release).

### Fase 4: Auditoría de comandos y funcionalidades (`VALIDADO` estáticamente y en pruebas unitarias; proveedores externos y live WhatsApp pendientes de ejecución controlada)
- Skills aplicadas: `search-first`, `systematic-debugging`, `modern-javascript-patterns`, `test-driven-development`, `verification-before-completion`.
- Cambios implementados:
  1. **Auditoría automatizada de catálogo (`scripts/audit-plugins.mjs`, `docs/command-catalog-audit.md`):** inventario estático de los `170` archivos en `plugins/*.js` (`35 PASS`, `58 BLOCKED` por proveedor HTTP/`ffmpeg`, `77 NO TEST`, `0 FAIL`), detectando `0` imports relativos rotos, `0` expresiones con estado (`g`/`y`) y `1` colisión exacta de alias (`robar` entre `plugins/rpg-steal.js` y `plugins/tools-stickers.js`).
  2. **Resolución de colisión y defecto en perfil (`plugins/tools-stickers.js`, `plugins/profile-profile.js`):** renombrado el alias colisionante `robar` de stickers a `robarsticker` (conservando `take` y `wm`), dejando `robar` exclusivamente en `plugins/rpg-steal.js`; corregida lectura `global.db.data.users[userId]?.name` antes de inicializar el usuario en `plugins/profile-profile.js`.
  3. **Identidad internacional y LID (`lib/chat-targets.js`, `lib/simple.js`):** añadido `formatJidFallbackLabel` para formatear únicamente `@s.whatsapp.net` con `awesome-phonenumber` y nunca tratar `@lid` u otros JIDs como números telefónicos.
- Verificación tras la última edición:
  - `node scripts/audit-plugins.mjs`: exit `0` (`170` plugins, `0` colisiones, `0` imports rotos, `0` RegExp con estado).
  - `node --check`: exit `0` (`SYNTAX_OK`).
  - `npm test`: exit `0`, **345 pruebas en 45 suites (343 aprobadas, 0 fallidas, 2 omitidas por falta de `ffmpeg`)**, incluyendo 4 nuevas pruebas en `test/command-audit.test.mjs`.

### Fase 5: Rendimiento y recursos (`VALIDADO` en cargas sintéticas y límites en runtime)
- Skills aplicadas: `nodejs-backend-patterns`, `supabase-postgres-best-practices`, `systematic-debugging`, `test-driven-development`, `verification-before-completion`.
- Cambios implementados:
  1. **Presupuestos acotados (`lib/runtime-budgets.js`):** `resolveWaQueryTimeoutMs` (por defecto `60000` ms, rango `10000..180000` ms, reemplaza `defaultQueryTimeoutMs: 0` en `index.js` y `plugins/sockets-serbot.js`) y `setBoundedTtlEntry` (expiración TTL y evicción FIFO acotada).
  2. **Límites de memoria en cachés (`index.js`, `plugins/sockets-serbot.js`):** `msgRetryCounterCache` y `userDevicesCache` con `maxKeys: 5000`; `msgRetryCache` de subbots con `stdTTL: 1800, checkperiod: 300, maxKeys: 1000`; `__subbotSessionDirCache` acotado a `500` entradas (`ttlMs: 30000`).
  3. **Benchmark reproducible y presupuesto documentado (`scripts/benchmark-runtime.mjs`, `docs/performance-budget.md`):** `108.43 ms` para `5000` comandos + `20` subbots sintéticos + backpressure de cola (`80` aceptados, `40` rechazados), `RSS 48.82 -> 61.57 MB`, `HeapUsed 5.13 -> 5.97 MB`, lag p99 `10.658 ms` (resolución `10 ms`).
- Verificación tras la última edición:
  - `node --check`: exit `0` (`SYNTAX_OK`).
  - `npm test`: exit `0`, **347 pruebas en 45 suites (345 aprobadas, 0 fallidas, 2 omitidas por falta de `ffmpeg`)**, incluyendo 2 nuevas pruebas en `test/runtime-budgets.test.mjs`.

### Fase 6: Transporte WhatsApp y evaluación Baileys (`VALIDADO` offline; gate live `BLOQUEADO` por falta de cuenta de prueba)
- Skills aplicadas: `search-first`, `dependency-upgrade`, `security-review`, `test-driven-development`, `verification-before-completion`.
- Cambios implementados:
  1. **Adaptador de transporte conectado en runtime (`lib/store.js`, `index.js`):** reemplazada la desestructuración rígida `(await import('baileys')).default` por `normalizeBaileysModule(await import('baileys'))` (`src/adapters/whatsapp/module-contract.js`), manteniendo compatibilidad tanto con CommonJS legacy como con ESM moderno sin alterar el lockfile.
  2. **Matriz de evaluación y decisión técnica (`docs/baileys-migration.md`):** comparativa entre `GataNina-Li/Baileys#36273665`, `Yudzxml/Baileys#68cd3793` y upstream `WhiskeySockets/Baileys`, junto con inventario real de exports. **Decisión:** conservar `GataNina-Li/Baileys@36273665` y posponer la migración hasta superar las pruebas live obligatorias en una cuenta desechable autorizada.
- Verificación tras la última edición:
  - `node scripts/check-baileys-candidate.mjs .`: exit `0` (`missing: []`, `stickerPack: true`, `nativeFlow: true`, `soundSticker: []`, `livePairingVerified: false`, `liveDeliveryVerified: false`).
  - `node --check`: exit `0` (`SYNTAX_OK`).
  - `npm test`: exit `0`, **348 pruebas en 45 suites (346 aprobadas, 0 fallidas, 2 omitidas por falta de `ffmpeg`)**, incluyendo prueba de contrato y enlace `store.bind` en `test/baileys-candidate.test.mjs`.

### Fase 6 (continuación): Migración a `baileys@7.0.0-rc14` oficial y retiro de adaptadores CJS (`VALIDADO` offline; gate live `PENDIENTE`)
- Cambios implementados:
  1. **Actualización de transporte (`package.json`, `package-lock.json`):** reemplazo del fork `GataNina-Li/Baileys#36273665` por el paquete oficial `baileys@7.0.0-rc14` (`WhiskeySockets/Baileys` en npm) y eliminación de `allowScripts`. [`scripts/dependency-audit.mjs`](file:///home/OguriCap-Bot-dev/scripts/dependency-audit.mjs) ahora acepta semver exacto fijado o SHA de 40 caracteres para `baileys`.
  2. **Retiro de adaptadores legacy y uso de ESM directo:** eliminado `lib/patch-jimp-runtime.js`; retirado `normalizeBaileysModule` de runtime en [`index.js`](file:///home/OguriCap-Bot-dev/index.js) y [`lib/store.js`](file:///home/OguriCap-Bot-dev/lib/store.js); retirado fallback `baileys.default` / `makeWALegacySocket` en [`lib/simple.js`](file:///home/OguriCap-Bot-dev/lib/simple.js), [`handler.js`](file:///home/OguriCap-Bot-dev/handler.js), [`plugins/sockets-serbot.js`](file:///home/OguriCap-Bot-dev/plugins/sockets-serbot.js), [`plugins/_allfake.js`](file:///home/OguriCap-Bot-dev/plugins/_allfake.js), [`plugins/_infomessage.js`](file:///home/OguriCap-Bot-dev/plugins/_infomessage.js), [`plugins/_templateResponse.js`](file:///home/OguriCap-Bot-dev/plugins/_templateResponse.js), [`plugins/tools-tenor.js`](file:///home/OguriCap-Bot-dev/plugins/tools-tenor.js) y [`scripts/check-whatsapp-capabilities.mjs`](file:///home/OguriCap-Bot-dev/scripts/check-whatsapp-capabilities.mjs) (y eliminado import sin uso en [`plugins/downloads-pinterest.js`](file:///home/OguriCap-Bot-dev/plugins/downloads-pinterest.js)).
- Verificación:
  - `node scripts/check-whatsapp-capabilities.mjs`: `nativeFlow: true`, `carousel: true`, `poll: true`, `event: true`, `album: true`, `stickerPack: true`, `liveDeliveryVerified: false`.
  - `node scripts/check-baileys-candidate.mjs .`: `missing: []`, `legacyDefaultNamespace: false`, `modernNamedExports: true`, `legacySocket: false`, `stickerPack: true`, `nativeFlow: true`.
  - `node scripts/dependency-audit.mjs check .`: `Lockfile manifest consistency verified`.
  - `npm audit --omit=dev --json`: `6` high, `12` moderate, `0` critical (`18` total); `npm audit --json`: `7` high, `14` moderate, `0` critical (`21` total).
  - `npm test`: exit `0`, **348 pruebas en 45 suites (346 aprobadas, 0 fallidas, 2 omitidas por falta de `ffmpeg`)**.

### Fase 7: Panel web, Vercel, estado en tiempo real y UX (`VALIDADO` local; Vercel remoto y browser Chromium `BLOQUEADO` por entorno)
- Cambios implementados:
  1. **Instalación determinista en Vercel ([`vercel.json`](file:///home/OguriCap-Bot-dev/vercel.json)):** actualizado `installCommand` a `cd frontend-next && npm ci --legacy-peer-deps --no-audit --no-fund`.
  2. **Sincronización HTTP/Socket.IO y auth cross-origin:** [`SocketContext.tsx`](file:///home/OguriCap-Bot-dev/frontend-next/src/contexts/SocketContext.tsx) ahora prioriza `NEXT_PUBLIC_API_URL` en producción antes del fallback de origen; [`AuthContext.tsx`](file:///home/OguriCap-Bot-dev/frontend-next/src/contexts/AuthContext.tsx) prefija `NEXT_PUBLIC_API_URL` y envía `credentials: 'include'` en `logout`/`changePassword`/`resetPassword`; [`api.ts`](file:///home/OguriCap-Bot-dev/frontend-next/src/services/api.ts) evita `/api/auth/refresh` cuando falla `/api/auth/login`; [`BotGlobalStateContext.tsx`](file:///home/OguriCap-Bot-dev/frontend-next/src/contexts/BotGlobalStateContext.tsx) exige `isAuthenticated` antes de consultar el estado global; eliminado `frontend-next/src/contexts/BotStateContext.tsx` (0 bytes, sin referencias).
  3. **Auditoría documentada:** creada [`docs/panel-ux-audit.md`](file:///home/OguriCap-Bot-dev/docs/panel-ux-audit.md) con resultados de rutas, UX/accesibilidad y revisión de `README.md`.
- Verificación:
  - `npx tsc --noEmit` y `npm run build` en `frontend-next/`: exit `0`.
  - Smoke HTTP local (`http://127.0.0.1:3105`): `HTTP 200` y `NEXT_ERR=0` en `/`, `/login`, `/dashboard`, `/bot`, `/subbots`, `/plugins` y `/configuracion`. Playwright MCP reportó falta de binario `/opt/google/chrome/chrome` en el host.
  - `node scripts/dependency-audit.mjs check .`: `Lockfile manifest consistency verified`.
  - `npm test`: exit `0`, **348 pruebas en 45 suites (346 aprobadas, 0 fallidas, 2 omitidas por falta de `ffmpeg`)**.

### Fase 8: Validación integrada y candidato de release (`NO-GO` para producción directa por gates externos pendientes)
- Entregable: creado [`docs/release-candidate-report.md`](file:///home/OguriCap-Bot-dev/docs/release-candidate-report.md) con matriz consolidada de verificación, resumen de commits en `origin/dev..HEAD`, inventario de auditorías (`security`, `command-catalog`, `performance`, `baileys`, `panel-ux`), requisitos de infraestructura y plan de respaldo/reversión.
- Verificación integrada sobre `dev`:
  - `node scripts/dependency-audit.mjs check .` y `check frontend-next`: `Lockfile manifest consistency verified`.
  - `node --check` sobre JS/MJS/CJS fuera de `frontend-next/`: `SYNTAX_OK`.
  - `cd frontend-next && npx tsc --noEmit`: `TSC_OK`.
  - `node scripts/check-whatsapp-capabilities.mjs` y `node scripts/check-baileys-candidate.mjs .`: `missing: []`, `modernNamedExports: true`, `stickerPack: true`, `nativeFlow: true`.
  - `npm audit --omit=dev --json`: raíz (`0` critical, `6` high, `12` moderate, `18` total); `frontend-next` (`1` critical, `2` high, `4` moderate, `7` total).
  - `npm test`: exit `0`, **348 pruebas en 45 suites (346 aprobadas, 0 fallidas, 2 omitidas por `# FFmpeg not installed`)**.
  - Higiene git (`git ls-files` + `git diff origin/dev..HEAD`): sin secretos, credenciales ni logs rastreados; `/home/OguriCap-Bot` intacto.
- Decisión: **`NO-GO` a `main`/producción** hasta superar prueba live de WhatsApp (bloqueada en este host por `statusCode=405`), CI remoto + Vercel sobre SHA subido, y pruebas con `ffmpeg` y Chromium disponibles.

### Cierre en vivo post-Fase 8: CI, Seguridad, Next.js 16 y validación Podman (`GO`)
- Cambios y verificaciones finales sobre `dev` (`2605d731` .. `0b137d62`):
  1. **CI Node 20 (`2605d731`):** eliminado `timer.unref?.()` en [`src/bootstrap/shutdown.js`](file:///home/OguriCap-Bot-dev/src/bootstrap/shutdown.js) para evitar cancelación prematura del event loop en pruebas de timeout.
  2. **Seguridad y Next.js 16 (`06e3beef`, `cd9007b9`):** actualizados `nodemailer@^10.6.2`, `geoip-lite@^2.0.3`, overrides `minimatch@^3.1.5` y `serialize-javascript@^7.1.4`, y salto de `frontend-next` a `next@^16.4.6` (`npm audit --omit=dev` en panel con `0` vulnerabilidades totales; bot con `0` high/critical).
  3. **Podman / Vercel / WhatsApp live (`943d3d74`, `3e0b2e0a`, `65c8dd20`, `0b137d62`):** movido `vercel.json` a `frontend-next/`; añadido `--legacy-peer-deps` a `frontend-next/Dockerfile`; eliminado `lib/wa-version.js` usando `fetchLatestWaWebVersion()` directamente desde `'baileys'` en [`index.js`](file:///home/OguriCap-Bot-dev/index.js) y [`plugins/sockets-serbot.js`](file:///home/OguriCap-Bot-dev/plugins/sockets-serbot.js).
- Evidencia verificada:
  - `CI` (`46586198183` sobre `0b137d62`): `success` (`1m28s`).
  - `Dependency Security` (`46580282718` sobre `cd9007b9`): `success` (`bot` y `panel`).
  - Vercel Preview (`54R8UmRrVbWR9xWgUh5oBYy5YfBT`): `● Ready`.
  - Podman en vivo: `whatsapp-bot`, `admin-panel` y `oguricap-postgres` `healthy`; `/api/health` `ready: true`, `bot: "connected"`; Principal (`Min`) y SubBot (`𝑻𝒉𝒆 𝑺𝒕𝒂𝒓𝒔☆`) reconectados y atendiendo comandos reales (`tt`).
- Decisión actualizada en [`docs/release-candidate-report.md`](file:///home/OguriCap-Bot-dev/docs/release-candidate-report.md): **`GO`** (pendiente únicamente de aprobación del propietario para PR/merge a `main`).


### 13/12/2026 — Fase 9B: selector inicial Oguri Music (IMPLEMENTADO SIN VALIDAR)
- `plugins/downloads-play.js`: selector explícito `.music <búsqueda>` / `.play --menu <búsqueda>`; reutiliza búsqueda, IDs canónicos, adaptador interactivo y alias actuales de descarga. Texto alternativo completo; Live informa indisponibilidad y no inicia llamadas. No cambia `.play` directo ni añade dependencias.
- `test/music-selection.test.mjs`: pruebas de opciones, validación de ID/prefijo, metadatos, alias y uso vacío. Pruebas locales focalizadas del diseño de helper aislado: 3/3; no equivalen a pruebas del repositorio. Clon local bloqueado por resolución DNS; suite completa, CI, build y WhatsApp live pendientes para este SHA. Skills consultadas: TDD, modern-javascript-patterns, security-review (parcial), verification-before-completion; no se ejecutó instalación de skills en VPS.
- Aprobación conceptual de la última maqueta registrada en el plan. Sin cambios de transporte, sesiones, despliegue ni publicación.

### 13/12/2026 — Fase 9B: núcleo de cola musical (incremento aislado)
- CI del selector anterior (fe90f0a): ejecución 49144074464, conclusion success, consultada por GitHub API. Las pruebas live y la disponibilidad real de botones siguen pendientes.
- Nuevo `lib/music-queue.js`: cola acotada (100 por defecto), validación de IDs, metadatos inmutables, start idempotente, skip/stop, repeat track/queue y descarte de pistas fallidas. Tokens de reproducción por instancia invalidan eventos tardíos tras skip/stop. No hay transporte, llamadas, persistencia ni comandos conectados aún. Cada sesión autorizada deberá poseer su propia instancia; los tokens no son credenciales.
- Prueba local aislada con Node v22.16.0: `node --check lib/music-queue.js` y `node --test test/music-queue.test.mjs`, 5/5 aprobadas, 0 fallos. Stub inicial: 5 fallos esperados. Blobs locales probados: 88068049ce003b5c7a0a306d2dbc6cce6e6986a5 y 349bcb05c7a924b670d35b969b386a4de2184476. CI del nuevo commit, suite completa y build no comprobados en esta sesión.
- Baileys dev sigue en 7.0.0-rc14; peer oficial de baileys-voip inspeccionado: ^7.2.0. No instalar ni habilitar VoIP sobre esta versión. No se modificaron sesiones, dependencias ni UI; falta PoC aislada, gestor de llamadas, persistencia y conexión al selector.

### 13/12/2026 — Fase 9B: gestor de reservas musicales aislado
- CI del núcleo de cola (7b05f9b): ejecución 49144661130, conclusion success, consultada mediante GitHub API.
- Nuevo lib/music-sessions.js: registro en memoria por cuenta/chat, propietario y consentimiento explícito, reserva idempotente y límites globales (1 sesión y 100 pistas por defecto). Reutiliza music-queue.js. Los handles cerrados no afectan nuevas sesiones; limpieza por cuenta y global disponible para futura integración del ciclo de vida. No inicia llamadas ni está conectado a comandos. IDs deben derivarse de contexto autenticado y normalizado; los handles son internos, no credenciales. Sin persistencia, timeout de inactividad, permisos DJ delegados ni transporte todavía.
- Prueba local aislada Node v22.16.0: stub inicial 5 fallos; node --check lib/music-sessions.js y node --test test/music-queue.test.mjs test/music-sessions.test.mjs: 10/10 aprobadas, 0 fallos. Blobs locales probados: 6e74c52d8be2fa8c2e6f4ca031680e926e67f6b0 y 24aa1295807780b22ecfe734fcb51c92d91b7c09; cola 88068049ce003b5c7a0a306d2dbc6cce6e6986a5. CI y suite completa del nuevo SHA pendientes. No se modificaron dependencias ni sesiones WhatsApp.

### 13/12/2026 — Fase 9B: controlador de reproducción desacoplado
- CI del gestor de sesiones (2855014): ejecución 49145652929, conclusion success, consultada mediante GitHub API.
- Nuevo lib/music-playback.js: controlador por sesión con adaptador inyectado, estados idle/loading/playing/paused/closed, pause/resume, avance natural, skip/stop y cierre idempotente. Cancela preparación con AbortSignal e invalida callbacks tardíos. Si falla el recurso, avanza sin repetir la pista fallida. El adaptador futuro debe respetar cancelación y timeouts, liberar recursos en rechazo y devolver controles síncronos asociados a un recurso (no detener una pista nueva al liberar una antigua). Cerrar el controlador antes de liberar la sesión.
- Pruebas locales con Node v22.16.0: stub inicial 6 fallos; node --check lib/music-playback.js y node --test test/music-queue.test.mjs test/music-sessions.test.mjs test/music-playback.test.mjs: 16/16 aprobadas, 0 fallos. Blobs probados 98e973bc64b629563f230e1ac02558ed36bfc31e y 8abfc2ce2a347f93cd6ff89084263faf3602cc30. Clon completo sigue bloqueado por DNS; no se ejecutó suite completa/build local. CI del nuevo SHA pendiente.
- Referencia oficial: packages/voip/src/player.ts (AudioPlayer.play/pause/unpause/stop). No hay adaptador VoIP real, persistencia, medición de audio ni comandos conectados al controlador. Pendiente validar timeout, cleanup real y concurrencia en integración; no cambiar Baileys, sesiones ni despliegue todavía.

### 13/12/2026 — Fase 9B: adaptador de audio VoIP (prueba aislada)
- CI del controlador (59b6237): ejecución 49146960011, conclusion success, consultada mediante GitHub API.
- Revisado upstream WhiskeySockets/Baileys, packages/voip/src/player.ts, resource.ts y call.ts: AudioPlayer puede emitir idle antes de error; AudioResource.error permite distinguir FFmpeg fallido; Call.subscribe devuelve unsubscribe asociado a esa suscripción.
- Nuevo lib/music-voip-adapter.js: contrato de createMusicPlayback con factories inyectadas, llamada previamente autorizada y activa; recurso y reproductor por pista, pausa/reanudación, cancelación, limpieza e invalidación de eventos. Diferencia final natural y error incluso si idle precede error. No inicia llamadas, no graba audio, no importa el paquete opcional ni acepta URLs directas de usuarios para FFmpeg. El futuro gestor debe cerrar el controlador cuando termine la llamada y el proveedor debe resolver medios autorizados, respetar AbortSignal/timeouts y limpiar recursos al rechazar.
- Pruebas aisladas con Node v22.16.0: stub inicial 7 fallos; node --check y node --test test/music-voip-adapter.test.mjs: 7 aprobadas, 0 fallos usando dobles de Call/AudioPlayer/AudioResource. Blobs probados 769cb2a584b7536686a55f1f443036c9e0408fcd y a6452a90541c4a4c9701cae1ebbd39c120167c0c. git ls-remote falla por DNS en el entorno local; suite completa y CI del nuevo SHA pendientes. No equivale a prueba de integración con el paquete real.
- Pendiente: gestor de establecimiento/cierre de llamadas con timeout y consentimiento, resolver y preparación segura de medios, actualización compatible de Baileys oficial, prueba de integración real, persistencia y controles de chat. Sin modificación de dependencias, credenciales, sesiones o despliegue.

### 13/12/2026 — Fase 9B: ciclo de vida de llamadas privadas (aislado)
- CI del adaptador anterior (a1df601): ejecución 49151328886, in_progress al inicio de esta revisión; volver a consultar.
- Nuevo lib/music-calls.js: gestor inyectable que reserva una sesión, exige consentimiento explícito y chat privado del solicitante (JID/LID normalizado), evita inicio duplicado, espera estado activo, conecta el controlador inyectado y cierra recursos antes de liberar la reserva. Timeout predeterminado 30 s para establecer la llamada. Cancelación/timeout durante place no cancelable mantiene la reserva hasta que la operación termine y se cierre la llamada tardía. Cierre por cuenta/global y reintento de limpieza fallida disponibles; el integrador debe derivar el scope de contexto autenticado y no exponer los handles a usuarios.
- Prueba local real con Node v22.16.0: stub inicial 6 fallos; node --check lib/music-calls.js y node --test test/music-calls.test.mjs: 6/6 aprobadas, 0 fallos. Blobs probados 13d7a892af07bd3ef5ed419fc406f00f6270b587 y 015c3303d2f840f5a563105a4750676608688af4. Se usaron dobles de llamada, reserva y controlador; no es integración real ni prueba de WhatsApp. Clon completo bloqueado por DNS; CI/suite completa del nuevo SHA pendientes.
- Alcance deliberadamente privado; no inicia llamadas por sí solo, no importa VoIP, no modifica dependencia ni sesiones. Pendiente conectar fábricas reales, normalización de identidad/autorización, cierre del CallManager por socket, límite de duración/inactividad y observabilidad de cleanup. Una operación place/hangup que nunca termine retiene capacidad: el integrador debe aplicar recuperación segura del motor, no liberar a ciegas ni abrir otra llamada. Las llamadas grupales, resolución/preparación autorizada de medios, compatibilidad de versiones y comandos siguen pendientes.

### 13/12/2026 — Fase 9B: confirmar terminación antes de liberar capacidad
- CI de a1df601: ejecución 49151328886, success confirmado. Durante esta sesión dev avanzó a aaf7a47 con el gestor de llamadas; se respetó ese commit y se descartó la implementación local alternativa para no duplicar módulos.
- Reproducido sobre blob 13d7a892af07bd3ef5ed419fc406f00f6270b587: si hangup resuelve pero call.status no es ended, cleanup libera la reserva. Corrección mínima: conservar capacidad y permitir reintento hasta confirmar ended.
- Node v22.16.0, test/music-call-cleanup.test.mjs: antes 1 fallo (Missing expected rejection), después 1 aprobado; node --check lib/music-calls.js exitoso. Blobs probados 0057a1b6fe5a97b4f092de3b18a0bdd1090a205d y e55b0e0e9efefcc467e22bb724d653f90bdfadcd. No se ejecutó suite completa, build ni llamada real. El CI del nuevo SHA queda por comprobar. La integración de medios, transporte y comandos continúa pendiente.

### 13/12/2026 — Fase 9B: preparación de medios compartida (incremento aislado)
- CI del cierre de llamadas (3c17ea8): ejecución 49151791628, conclusion success, consultada mediante GitHub API.
- Revisado lib/play-audio-cache.js y plugins/downloads-play.js: caché existente de MP3 por ID, integridad SHA-256, caducidad; conversiones y proveedores todavía acoplados al plugin. Nuevo lib/music-media.js: preparador inyectable compatible con el adaptador VoIP, consulta caché primero y opcionalmente un resolver autorizado por ID canónico. Rechaza ID inválido, bytes vacíos o mayores a 16 MiB, limita espera a 60 s por defecto, propaga cancelación, descarta resultados tardíos y entrega un Readable al factory de AudioResource (inlineVolume). Nunca reenvía URL de usuario a FFmpeg. No descarga ni transcodifica directamente; las dependencias deben garantizar bytes de audio validados y límites propios de lectura, descarga, formato y cleanup. El timeout de espera no detiene por sí solo una dependencia que ignore la señal.
- Node v22.16.0 local: stub inicial 0/6 aprobadas (6 fallos y advertencia por rechazo asíncrono del stub); node --check lib/music-media.js y node --test test/music-media.test.mjs: 6/6 aprobadas, 0 fallos. Blobs probados 88856c651561745cc1bdec24132431959e6dbc84 y c36603412dd66ea45ddee7f358b7b14f029f67a0. Fixtures sintéticos y factories de prueba, no FFmpeg ni llamadas reales. git ls-remote bloqueado por DNS; suite completa y build locales no ejecutados.
- Pendiente extraer/conectar resolver seguro de proveedores existentes, misma instancia/configuración de caché, límites de bytes durante lectura, validación y cancelación real del proveedor, composición de módulos y PoC de transporte oficial. No modifica descargas directas, dependencias, sesiones o producción.

### 13/12/2026 — Fase 9B: composición del servicio Live
- CI de b6d4097: ejecución 49152100934, conclusion success, consultada por GitHub API.
- Nuevo lib/music-live-service.js: compone los seis módulos existentes, con factories de transporte y medios inyectadas. Desactivado por defecto; play valida ID antes de reservar y exige consentimiento privado mediante el gestor de llamadas. enqueue no inicia llamadas; status, pause, resume, skip, stop, repeat, leave, closeAccount y shutdown disponibles para integración interna. stop vacía la cola sin colgar; leave cierra llamada y libera capacidad. shutdown impide nuevos inicios. Límite predeterminado de una sesión por proceso si se instancia una única vez.
- Prueba local Node v22.16.0: los seis módulos base fueron copiados del repositorio y sus blobs coincidieron con los de dev. Stub inicial 5 fallos; node --check lib/music-live-service.js y node --test test/music-live-service.test.mjs: 5/5 aprobadas, 0 fallos. Blobs probados 77d1a61593ff99254137e9fa0c9ece24f9e0ac53 y 8ae78fe56ea9b689458a99a50b7ca7a3f871701b. Integración de módulos reales con dobles de Call, AudioPlayer, AudioResource y caché. git ls-remote falla por DNS; suite completa y build locales no ejecutados.
- No conectado a bootstrap, sockets, comandos ni proveedores reales. Falta confirmar fábrica VoIP oficial, autorización/normalización de scope, aislamiento de registro por proceso, límites de duración e inactividad, rate limit, observabilidad, recuperación segura de cleanup pendiente y validación de audio. No habilitar antes de pruebas live autorizadas. No se modificaron dependencias, sesiones, main ni despliegue.

### 13/12/2026 — Fase 9B: puerta de compatibilidad y registro de sockets VoIP
- CI de 301c88c: ejecución 49152751156, in_progress al comienzo de la revisión; consultar resultado.
- Upstream oficial consultado: packages/baileys/package.json (7.2.1), packages/voip/package.json (0.1.1, peer baileys ^7.2.0 y node-datachannel >=0.33.6), packages/voip/src/index.ts y docs/migration/v7-2-0.mdx. La versión 7.0.0-rc14 fijada en dev no satisface el peer. La migración debe revisar requestPairingCode, tipos de claves de autenticación, getMessage y códigos de desconexión; no aplicar actualización automática.
- Nuevo lib/music-voip-runtime.js: carga opcional desactivada por defecto, comprueba manifests instalados y exports necesarios, restringe la versión del adaptador al 0.1.1 inspeccionado, exige versión estable 7.2+ de Baileys (major 7) y relay compatible. Registro interno de sockets por cuenta, inicialización perezosa de CallManager, rechazo de asociaciones duplicadas y desconexión obsoleta. Detach bloquea nuevos inicios, espera operaciones pendientes y confirma cierre de llamadas tardías; fallo retiene registro para reintento. El integrador debe coordinar cierre del servicio de sesiones con detach, validar identidades, confirmar terminación de llamadas ya entregadas y gestionar timeouts de limpieza.
- Verificación local Node v22.16.0: stub inicial 0/6 aprobadas, 6 fallos; node --check lib/music-voip-runtime.js y node --test test/music-voip-runtime.test.mjs: 6/6 aprobadas, 0 fallos. Blobs probados d16bfaa7bcbe3e96c8fc63f70283d271a98e017b y b2463c887dfcc919e5bc4df4ece0067f8a767d19. Pruebas con manifests y managers simulados; no certifican instalación del paquete nativo, disponibilidad de FFmpeg o protocolo WhatsApp. git ls-remote volvió a fallar por DNS; suite completa y build locales no ejecutados.
- Sin cambios de dependencias, bootstrap, sockets de producción ni sesiones. Pendiente lockfile de candidato, auditoría, PoC real aislada, conexión explícita a servicio y comandos, integración del cierre global y proveedores.

### 13/12/2026 — Fase 9B: evaluación aislada del candidato Baileys VoIP
- CI de 301c88c (49152751156) y 4b2e2e6 (49153081639): success confirmado mediante GitHub API.
- Candidato propuesto, no versión desplegada: baileys@7.2.1, baileys-voip@0.1.1, node-datachannel@0.33.6. Corresponde a manifests upstream inspeccionados; disponibilidad del registro npm aún no comprobada localmente.
- Nuevo workflow .github/workflows/baileys-voip-candidate.yml: ejecución manual o push dev de sus archivos, runner desechable, permisos contents: read, checkout sin credenciales persistentes, sin sesiones reales ni despliegue. Instala candidato exacto solo en el runner, comprueba exports, protobuf, importación del relay, FFmpeg y contrato del reproductor, ejecuta npm test y auditoría de dependencias. El manifiesto y lockfile versionados permanecen intactos. Cualquier incompatibilidad debe resolverse antes de proponer migración.
- Nuevo scripts/check-music-voip-candidate.mjs: comprobación offline; no crea sockets, vinculación ni llamadas. Node v22.16.0: node --check exitoso. Python/PyYAML: estructura, permisos y siete pasos comprobados. Blobs locales: workflow 6507b662629f349cc118ad5fddcb8c2ef1cc8781 y script e3a6bd3540901b2e04c59896348fde3833edffc5. npm view baileys@7.2.1 falló por EAI_AGAIN registry.npmjs.org. No se ejecutó el workflow ni la prueba de importación localmente; ejecución remota pendiente de confirmación. Pruebas live, pairing y sesión siguen pendientes.

### 13/12/2026 — Fase 9B: resultado del candidato y evidencia comparativa
- GitHub Actions 49153688730, job 151206165422: instalación exacta de Baileys 7.2.1, VoIP 0.1.1 y node-datachannel 0.33.6 exitosa; FFmpeg, relay y contrato del reproductor aprobados; npm test: 400/400 aprobadas, 45 suites, 0 fallos, 0 omitidas. Auditoría de producción falló: 25 hallazgos (24 moderados y 1 alto en tar). Resultado global: NO-GO para migración hasta resolver seguridad y validación live. No se asume que el hallazgo sea nuevo de VoIP ni se acepta la corrección sugerida automáticamente: el rango informado de tar y la versión sugerida requieren verificación.
- Se amplía el workflow candidato para comparar auditorías de la instalación bloqueada actual y candidata con summarizeAudit; el gate de high/critical permanece obligatorio y falla también ante reportes inválidos. Conserva manifiestos y lockfile candidato y evidencia JSON como artefactos del runner, sin desplegar ni modificar dependencias versionadas.
- Nuevo scripts/check-music-voip-audio.mjs: WAV sintético de 240 ms con el servicio real y factories oficiales, salida PCM a sink simulado, verifica frames no nulos, finalización natural y limpieza. No usa socket autenticado, llamada real ni medios externos. Usa la interfaz interna de suscripción de AudioPlayer del candidato como fixture de prueba; no es API pública de integración.
- Node v22.16.0: node --check de ambos nuevos scripts exitoso; hashes locales check-music-voip-audio.mjs aa8cf62e4d31bbabf9a553d4c3472b967faf72f8, compare-music-candidate-audits.mjs 65e6a0fdb0ae324f559ac10828ce681a5a85401b. Ejecución real de audio y comparación de auditorías pendientes en runner; no se certifica cierre de vulnerabilidad, protocolo ni pairing.

### 13/12/2026 — Fase 9B: audio oficial verificado y candidato de seguridad Node 22
- CI 02a05df (49153959951) y 6370b76 (49153981531): success. Workflow candidato 49153959898/job 151207034069: instalación, contratos, audio oficial con FFmpeg (4 frames PCM, final natural, cleanup) y 400/400 pruebas del bot, 0 fallos, aprobados. No es llamada real.
- Auditoría comparativa: baseline 24 moderate/1 high/0 critical; candidato 22 moderate/2 high/0 critical. tar es directo y alto en ambos; @mapbox/node-pre-gyp aparece alto en el candidato (moderado en baseline). No se atribuye automáticamente el cambio a VoIP. Gate de seguridad sigue bloqueado. Evidencia: artefacto 16692941255.
- Manifests upstream inspeccionados: isaacs/node-tar v8.1.8 (release 12/12/2026, engines Node >=22); Automattic/node-canvas v3.2.5 (engines ^18.12.0 || >=20.9.0; no dependencia directa de @mapbox/node-pre-gyp, usa prebuild-install y node-addon-api). tar 8.1.8 queda fuera del rango agregado <=8.0.1 observado; esto no garantiza ausencia de otros avisos.
- Añadido job hardened al workflow de candidato: Node 22, tar 8.1.8 tanto directo como override (evita conflicto EOVERRIDE), canvas opcional 3.2.5 y mismas tres dependencias VoIP fijadas, únicamente en checkout desechable. Comprueba importación/contrato de tar y canvas, coherencia del lock, contratos VoIP, audio PCM y suite completa; auditoría JSON con gate high/critical vigente y artefactos separados. El job original se conserva como control.
- No se ha ejecutado el nuevo job en esta sesión ni se afirma que las vulnerabilidades estén resueltas. Pendiente resultados, pruebas específicas de archivos comprimidos, revisión de compatibilidad Node 22 en bot/panel/Docker/VPS, y PoC autorizada en WhatsApp. No se modificó package.json, lockfile, sesiones o producción.

# Informe de Validación Integrada y Candidato de Release — Fase 8 (2026-12-01)

## 1. Identificación del candidato

- **Repositorio de trabajo:** `/home/OguriCap-Bot-dev` (`SebasLoadJs/OguriCap-Bot`)
- **Rama:** `dev` (estado base de código hasta commit `35cd34d2`, antes de este documento)
- **Workspace hermano intacto:** `/home/OguriCap-Bot` permanece en `fix/background-message-sync` sin modificaciones.
- **Commits en `origin/dev..HEAD`:**
  - `35cd34d2` — `feat(panel): harden vercel install config and complete phase 7 web panel audit`
  - `a0ab2884` — `feat(transport): migrate to official baileys@7.0.0-rc14 ESM and remove legacy CJS adapters`
  - `a7e34376` — `docs(baileys): complete transport evaluation matrix and adopt module-contract adapter`
  - `2122a1bf` — `perf(runtime): bound caches and WA query timeouts, add reproducible benchmark`
  - `b33ccebb` — `chore(plugins): add automated command catalog audit and fix collision/LID identity defects`
  - `66fd567f` — `fix(security): enforce route authorization, escape preview HTML and harden ffmpeg converter`
  - `90932b4a` — `feat(lifecycle): add bounded graceful shutdown coordinator for signals, sockets, HTTP and DB`
  - `7dd2c62d` — `fix(subbot): harden deletion path safety, replacement cleanup and late auth updates`
  - `3aa18f83` — `chore(skills): install pinned agent skills and portability docs`

## 2. Matriz consolidada de verificación (Fase 8)

| Verificación | Comando | Resultado observado | Estado |
|---|---|---|---|
| Consistencia de lockfiles | `node scripts/dependency-audit.mjs check .` y `check frontend-next` | `Lockfile manifest consistency verified` (ambos) | **PASS** |
| Sintaxis JS/MJS/CJS | `git ls-files -z -- '*.js' '*.mjs' '*.cjs' ':!frontend-next/**' \| xargs -0 -r -n 1 node --check` | `SYNTAX_OK` (exit `0`) | **PASS** |
| Typecheck Panel | `cd frontend-next && npx tsc --noEmit` | `TSC_OK` (exit `0`) | **PASS** |
| Build Panel (Fase 7) | `cd frontend-next && npm run build` | Build Next.js `14.2.35` exitoso; rutas principales `HTTP 200`, `NEXT_ERR=0` en `next start -p 3105` | **PASS (local)** |
| Pruebas automatizadas | `npm test` | **348 pruebas en 45 suites: 346 aprobadas, 0 fallidas, 2 omitidas** (`# FFmpeg not installed`) | **PASS (2 omitidas por entorno)** |
| Capacidades Baileys | `node scripts/check-whatsapp-capabilities.mjs` | `nativeFlow: true`, `carousel: true`, `poll: true`, `event: true`, `album: true`, `stickerPack: true`, `stickerPackTransport: false`, `nativeSoundSticker: false`, `liveDeliveryVerified: false` | **PASS (offline)** |
| Contrato Baileys ESM | `node scripts/check-baileys-candidate.mjs .` | `missing: []`, `legacyDefaultNamespace: false`, `modernNamedExports: true`, `legacySocket: false`, `stickerPack: true`, `nativeFlow: true` | **PASS (offline)** |
| Auditoría deps (raíz prod) | `npm audit --omit=dev --json` | `0` critical, `6` high, `12` moderate (`total: 18`) | **CON HALLAZGOS** |
| Auditoría deps (`frontend-next` prod) | `cd frontend-next && npm audit --omit=dev --json` | `1` critical (`next@14.2.35`), `2` high, `4` moderate (`total: 7`) | **CON HALLAZGOS** |
| Higiene de repo / secretos | `git ls-files` + `git diff origin/dev..HEAD` | `NO_TRACKED_SECRETS_OR_LOGS`, `NO_SECRET_PATTERNS_IN_DIFF` | **PASS** |
| Integración PostgreSQL real (Fase 3) | Base efímera `oguricap_phase3_ephemeral` | `PG_REAL_INTEGRATION_OK` (`Database.init`, escrituras concurrentes, `Database.close` y lectura) | **PASS (Fase 3)** |
| Prueba live WhatsApp (`baileys@7.0.0-rc14`) | Script aislado para `595974154768` | Socket cerrado inmediatamente en handshake con `statusCode=405` (`Connection Failure data={"reason":"405","location":"vll"}`) antes de `qr` | **BLOQUEADO** |
| CI remoto y Vercel remoto | — | No se realizó `push` de `dev` ni autenticación en Vercel CLI | **PENDIENTE** |
| E2E Chromium (Playwright MCP) | `browser_navigate` | Falta `/opt/google/chrome/chrome` en el host | **BLOQUEADO** |

## 3. Changelog resumido e informes por fase

- **Fase -1:** Instalación de 17 skills fijadas por SHA en `.agents/skills/` y `skills-lock.json`, `AGENTS.md`, `docs/agent-skills.md` y copia de control `OGURICAP_MASTER_PLAN.md`.
- **Fase 1:** Endurecimiento de borrado de subbots contra traversal/symlinks (`services/lib/subbot-helpers.js`), limpieza de leases y manejo seguro de `creloadHandler(true)` (`plugins/sockets-serbot.js`), y guardas tardías de QR/pairing (`lib/subbot-lifecycle.js`, `services/routes/subbots.js`, `index.js`).
- **Fase 2:** Coordinador acotado e idempotente de apagado limpio (`src/bootstrap/shutdown.js`, `lib/database.js`, `services/api.js`, `services/real-time-data.js`, `handler.js`, `index.js`) sin cerrar sesiones WhatsApp al detener el proceso.
- **Fase 3 ([`docs/security-audit-phase3.md`](file:///home/OguriCap-Bot-dev/docs/security-audit-phase3.md)):** Autorización JWT/admin en rutas de alertas, recursos, grupos, bot, logs y comandos personalizados; escape HTML en preview de correo; validación de extensión y whitelist de protocolo en `ffmpeg` (`lib/converter.js`); integración PostgreSQL real verificada.
- **Fase 4 ([`docs/command-catalog-audit.md`](file:///home/OguriCap-Bot-dev/docs/command-catalog-audit.md)):** Auditoría automatizada de **170 plugins** (`35` PASS, `58` BLOCKED externos/ffmpeg, `77` NO TEST estáticamente válidos, `0` FAIL), corrección de colisión `robar`, orden de inicialización en `profile-profile.js` y normalización `@lid` (`lib/chat-targets.js`, `lib/simple.js`).
- **Fase 5 ([`docs/performance-budget.md`](file:///home/OguriCap-Bot-dev/docs/performance-budget.md)):** Timeout por defecto de consultas WhatsApp (`60000` ms vía `lib/runtime-budgets.js`), cotas `maxKeys` en `NodeCache` y mapas TTL, más benchmark reproducible (`scripts/benchmark-runtime.mjs`).
- **Fase 6 ([`docs/baileys-migration.md`](file:///home/OguriCap-Bot-dev/docs/baileys-migration.md)):** Migración a `baileys@7.0.0-rc14` oficial (ESM puro), eliminación de `lib/patch-jimp-runtime.js` y adaptadores runtime heredados, y aceptación de semver exacto en `scripts/dependency-audit.mjs`.
- **Fase 7 ([`docs/panel-ux-audit.md`](file:///home/OguriCap-Bot-dev/docs/panel-ux-audit.md)):** Corrección de `vercel.json` (`npm ci --legacy-peer-deps`), prioridad de `NEXT_PUBLIC_API_URL` en `SocketContext.tsx` y `AuthContext.tsx`, corrección de interceptor `401` en `api.ts` y guarda de autenticación en `BotGlobalStateContext.tsx`.

## 4. Requisitos de infraestructura, respaldo y plan de despliegue/reversión

- **Requisitos:** Linux/Termux 64-bit, Node.js 20+ (verificado en `v24.22.3`), PostgreSQL operativo, `ffmpeg` e ImageMagick instalados en runtime, proxy inverso HTTPS para acceso externo al panel y `3001` / `8080` sin exponer PostgreSQL.
- **Respaldo obligatorio previo:** ejecutar `./oguricap.sh backup` (respalda base de datos, `.env` y `Sessions/`) antes de aplicar cambios en staging o producción.
- **Despliegue controlado (solo tras aprobación del propietario):**
  1. Subir rama `dev` al remoto y validar GitHub Actions (bot + panel) y despliegue preview en Vercel sobre el mismo SHA.
  2. Instalar `ffmpeg` en el host objetivo y correr `npm test` (confirmando 0 omitidas) + prueba live con cuenta desechable.
  3. Solo tras validar pairing QR/8-caracteres, mensajes, grupos, stickers y botones en WhatsApp real, considerar promoción a `main`.
- **Reversión (rollback):** mantener el tarball generado por `./oguricap.sh backup`; en caso de regresión tras el cambio, detener el servicio, restaurar el commit previo conocido estable en `dev`/`main`, reinstalar con `npm ci --legacy-peer-deps` y restaurar con `./oguricap.sh restore backups/<archivo>.tar.gz`.

## 5. Decisión GO / NO-GO

**DECISIÓN: `NO-GO` para promoción inmediata a `main` / producción.**

El código local en `dev` supera toda la validación automatizada offline y de build, pero permanecen **3 gates externos obligatorios** antes de declarar `GO`:
1. **Validación live WhatsApp sobre `baileys@7.0.0-rc14`:** en la prueba aislada desde este servidor contra `595974154768`, WhatsApp cerró la conexión inmediatamente durante el handshake con `statusCode=405` (`location: "vll"`) antes de emitir `qr`. Debe validarse QR, pairing de 8 caracteres, reconexión y envío de mensajes/stickers/nativeFlow desde la IP/entorno autorizado.
2. **CI remoto y Vercel preview sobre el SHA candidato:** pendiente hasta que el propietario autorice `push` de `dev` y valide el despliegue preview en Vercel.
3. **Entorno completo con `ffmpeg` y Chromium:** faltan `ffmpeg` (2 pruebas omitidas en `test/sound-sticker.test.mjs` y `test/sticker-engine.test.mjs`) y `/opt/google/chrome/chrome` (bloqueó E2E interactivo en Playwright MCP) en este host.

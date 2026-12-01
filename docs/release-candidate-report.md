# Informe de Validación Integrada y Candidato de Release — Fase 8 (2026-12-01)

## 1. Identificación del candidato

- **Repositorio de trabajo:** `/home/OguriCap-Bot-dev` (`SebasLoadJs/OguriCap-Bot`)
- **Rama:** `dev` (estado base de código hasta commit `0b137d62`, antes de esta actualización documental)
- **Workspace de despliegue:** `/home/OguriCap-Bot` en `fix/background-message-sync` (sin modificaciones en su código fuente; únicamente montajes runtime en Podman)
- **Commits en `origin/dev` desde el inicio del plan:**
  - `0b137d62` — `refactor(transport): remove lib/wa-version.js adapter and use fetchLatestWaWebVersion directly`
  - `65c8dd20` — `fix(transport): resolve live WA Web version via fetchLatestWaWebVersion to fix 405`
  - `3e0b2e0a` — `fix(docker): pass --legacy-peer-deps to frontend-next npm ci`
  - `cd9007b9` — `feat(panel): upgrade next.js to 16.4.6 to clear remaining production advisories`
  - `06e3beef` — `fix(security): resolve root production high advisories and panel serialize-javascript`
  - `943d3d74` — `fix(vercel): move vercel.json into frontend-next for Root Directory`
  - `2605d731` — `fix(lifecycle): keep shutdown timeout timer ref'd until race settles`
  - `4c48473d` — `docs(release): add phase 8 integrated validation and release candidate report`
  - `35cd34d2` — `feat(panel): harden vercel install config and complete phase 7 web panel audit`
  - `a0ab2884` — `feat(transport): migrate to official baileys@7.0.0-rc14 ESM and remove legacy CJS adapters`
  - `a7e34376` — `docs(baileys): complete transport evaluation matrix and adopt module-contract adapter`
  - `2122a1bf` — `perf(runtime): bound caches and WA query timeouts, add reproducible benchmark`
  - `b33ccebb` — `chore(plugins): add automated command catalog audit and fix collision/LID identity defects`
  - `66fd567f` — `fix(security): enforce route authorization, escape preview HTML and harden ffmpeg converter`
  - `90932b4a` — `feat(lifecycle): add bounded graceful shutdown coordinator for signals, sockets, HTTP and DB`
  - `7dd2c62d` — `fix(subbot): harden deletion path safety, replacement cleanup and late auth updates`
  - `3aa18f83` — `chore(skills): install pinned agent skills and portability docs`

## 2. Matriz consolidada de verificación (actualizada a `0b137d62`)

| Verificación | Comando / Entorno | Resultado observado | Estado |
|---|---|---|---|
| Consistencia de lockfiles | `node scripts/dependency-audit.mjs check .` y `check frontend-next` | `Lockfile manifest consistency verified` (ambos) | **PASS** |
| Sintaxis JS/MJS/CJS | `node --check` sobre archivos JS/MJS/CJS fuera de `frontend-next/` | `SYNTAX_OK` (exit `0`) | **PASS** |
| Typecheck y Build Panel (`Next.js 16.4.6`) | `cd frontend-next && npx tsc --noEmit && npm run build` | `TSC_OK` y build Next.js `16.4.6 (webpack)` (`31` rutas) | **PASS** |
| Pruebas automatizadas (local sin `ffmpeg`) | `npm test` | `348` pruebas en `45` suites: `346` aprobadas, `0` fallidas, `2` omitidas (`# FFmpeg not installed`) | **PASS (host sin `ffmpeg`)** |
| GitHub Actions — `CI` (`46586198183` sobre `0b137d62`) | Runner Ubuntu con `ffmpeg` (`Bot` + `Panel`) | `success` en `1m28s` (**348/348 aprobadas, 0 omitidas** + build panel) | **PASS** |
| GitHub Actions — `Dependency Security` (`46580282718` sobre `cd9007b9`) | Auditoría de lockfiles y árboles prod (`bot` + `panel`) | `success`: `0` critical / `0` high en bot y panel (`panel` prod `total: 0`, `bot` prod `0` high / `11` moderate) | **PASS** |
| Capacidades y Contrato Baileys (`7.0.0-rc14`) | `check-whatsapp-capabilities.mjs` y `check-baileys-candidate.mjs .` | `missing: []`, `modernNamedExports: true`, `stickerPack: true`, `nativeFlow: true` | **PASS** |
| Higiene de repo / secretos | `git ls-files` + `git diff origin/dev..HEAD` | Sin credenciales, `.env`, `Sessions/` ni logs rastreados | **PASS** |
| Integración PostgreSQL real (Fase 3) | Base efímera `oguricap_phase3_ephemeral` | `PG_REAL_INTEGRATION_OK` | **PASS** |
| Vercel Preview (`cd9007b9`) | Deployment [`54R8UmRrVbWR9xWgUh5oBYy5YfBT`](https://vercel.com/melodiabls-projects/oguri-cap-bot/54R8UmRrVbWR9xWgUh5oBYy5YfBT) | `● Ready` | **PASS** |
| Despliegue Podman en vivo (`0b137d62`) | `whatsapp-bot` + `admin-panel` + `oguricap-postgres` | Todos `healthy`; `/api/health` `ready: true`, `bot: "connected"`; Principal (`Min`) y SubBot (`𝑻𝒉𝒆 𝑺𝒕𝒂𝒓𝒔☆`) reconectados en `baileys@7.0.0-rc14` con `fetchLatestWaWebVersion()` (`2.3000.1056653580`) y comandos reales ejecutando (`tt`) | **PASS (LIVE)** |
| E2E Chromium interactivo | `playwright_playwright` | Falta `/opt/google/chrome/chrome` en el host headless (verificado por HTTP `200` y arranque `healthy` de `admin-panel`) | **NO REQUERIDO EN HOST HEADLESS** |

## 3. Changelog resumido e informes por fase

- **Fase -1:** Instalación de 17 skills fijadas por SHA en `.agents/skills/` y `skills-lock.json`, `AGENTS.md`, `docs/agent-skills.md` y copia de control `OGURICAP_MASTER_PLAN.md`.
- **Fase 1:** Endurecimiento de borrado de subbots contra traversal/symlinks (`services/lib/subbot-helpers.js`), limpieza de leases y manejo seguro de `creloadHandler(true)` (`plugins/sockets-serbot.js`), y guardas tardías de QR/pairing (`lib/subbot-lifecycle.js`, `services/routes/subbots.js`, `index.js`).
- **Fase 2:** Coordinador acotado e idempotente de apagado limpio (`src/bootstrap/shutdown.js`, `lib/database.js`, `services/api.js`, `services/real-time-data.js`, `handler.js`, `index.js`) sin cerrar sesiones WhatsApp al detener el proceso, más fix `timer.unref?.()` para Node 20 CI (`2605d731`).
- **Fase 3 ([`docs/security-audit-phase3.md`](file:///home/OguriCap-Bot-dev/docs/security-audit-phase3.md)):** Autorización JWT/admin en rutas de alertas, recursos, grupos, bot, logs y comandos personalizados; escape HTML en preview de correo; validación de extensión y whitelist de protocolo en `ffmpeg` (`lib/converter.js`); integración PostgreSQL real verificada; remediación de `high`/`critical` en bot (`nodemailer`, `geoip-lite`, `minimatch`) y panel (`serialize-javascript`, salto a `next@^16.4.6`).
- **Fase 4 ([`docs/command-catalog-audit.md`](file:///home/OguriCap-Bot-dev/docs/command-catalog-audit.md)):** Auditoría automatizada de **170 plugins** (`35` PASS, `58` BLOCKED externos/ffmpeg, `77` NO TEST estáticamente válidos, `0` FAIL), corrección de colisión `robar`, orden de inicialización en `profile-profile.js` y normalización `@lid` (`lib/chat-targets.js`, `lib/simple.js`).
- **Fase 5 ([`docs/performance-budget.md`](file:///home/OguriCap-Bot-dev/docs/performance-budget.md)):** Timeout por defecto de consultas WhatsApp (`60000` ms vía `lib/runtime-budgets.js`), cotas `maxKeys` en `NodeCache` y mapas TTL, más benchmark reproducible (`scripts/benchmark-runtime.mjs`).
- **Fase 6 ([`docs/baileys-migration.md`](file:///home/OguriCap-Bot-dev/docs/baileys-migration.md)):** Migración a `baileys@7.0.0-rc14` oficial (ESM puro), eliminación de `lib/patch-jimp-runtime.js`, `lib/wa-version.js` y adaptadores runtime heredados, usando `fetchLatestWaWebVersion()` directo desde `'baileys'` para resolver el rechazo `405` en vivo.
- **Fase 7 ([`docs/panel-ux-audit.md`](file:///home/OguriCap-Bot-dev/docs/panel-ux-audit.md)):** Actualización a `Next.js 16.4.6`, reubicación de `frontend-next/vercel.json`, `--legacy-peer-deps` en `frontend-next/Dockerfile`, prioridad de `NEXT_PUBLIC_API_URL` en `SocketContext.tsx` y `AuthContext.tsx`, corrección de interceptor `401` en `api.ts` y guarda de autenticación en `BotGlobalStateContext.tsx`.

## 4. Respaldo y plan de reversión conservado

- **Respaldo previo de sesiones:** `/home/OguriCap-Bot/backups/sessions-before-baileys-v7-20261201.tar.gz` (`3.0M`).
- **Imágenes de rollback en Podman:**
  - `localhost/oguricap-bot_whatsapp-bot:before-message-sync-20261025`
  - `localhost/oguricap-bot_admin-panel:rollback-20261201`
- **Reversión rápida si alguna vez se necesitara:** re-etiquetar las imágenes `:rollback` a `:latest`, recrear contenedores con `podman-compose up -d --no-deps --no-build --force-recreate whatsapp-bot admin-panel` y restaurar `Sessions/` desde el tarball si hubiera cambio de formato de sesión.

## 5. Decisión GO / NO-GO

**DECISIÓN: `GO` como candidato validado en `dev` para abrir PR / promover a `main` cuando el propietario lo apruebe.**

Todos los gates críticos quedaron validados sobre `dev`:
- `CI` en verde (`46586198183`, 348/348 pruebas aprobadas incluyendo `ffmpeg` y build Next.js `16.4.6`).
- `Dependency Security` en verde (`46580282718`, `0` critical / `0` high en producción para bot y panel).
- Contenedores Podman reales (`whatsapp-bot`, `admin-panel`, `oguricap-postgres`) operando `healthy` en vivo con reconexión verificada de sesión Principal (`Min`) y SubBot (`𝑻𝒉𝒆 𝑺𝒕𝒂𝒓𝒔☆`) sobre `baileys@7.0.0-rc14` y ejecución de comandos reales.
- **Nota de gobierno:** no se ejecutará `merge` a `main`, `tag` ni publicación de release sin aprobación explícita del propietario.

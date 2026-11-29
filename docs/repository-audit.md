# Repository audit — 2026-11-29

Baseline dev 03b13c382bf3977574f0dfb29b87cabfc04bf781: 591 tracked files (171 under plugins, 175 frontend, 97 services, 51 lib, 45 test, 19 root, 15 scripts, 18 other). CI passed 293 tests. Dependency audit still fails: Next.js critical advisory and bot high findings. Do not release on the basis of unit tests alone.

Largest code: plugins/pedidos.js ~230 KB; frontend-next/src/app/globals.css ~147 KB; lib/simple.js ~137 KB; index.js ~72 KB; plugins/sockets-serbot.js ~47 KB. Size alone is not proof of dead code. Review responsibilities and imports before extracting.

Comparative references (public documentation, not full source/security audits):
- https://github.com/khoichon/wa-bot-framework : separate context, command, prefix, permission, middleware and storage interfaces; explicit duplicate handling.
- https://github.com/LT-SYAII/botwa : modular TypeScript command handlers and reload.
- https://github.com/Tederby/WA-Bot-Engine : multi-instance lifecycle, message pipeline, JID helpers and architecture docs.
- https://github.com/onepixell/base-bot : isolated plugins, migrations and developer tooling.
- https://github.com/Maxorleans55/multi-bot : multi-session bot plus panel, categorized plugins.
Use these as patterns, not claims of overall superiority. Keep OguriCap-specific features and upstream credits.

Phase 0 (this commit): protect Docker context from secrets/Git history, make plugin root explicit and await initial load, age-gated application-only temp cleanup, disable unsafe in-chat session-key deletion and source mutation, correct repository URLs/installer defaults, remove nonexistent Windows npm script, use existing data backup script, relocate historical release notes. No runtime files are deleted.

Phase 1: produce inventory of commands/aliases/hooks/imports/runtime paths; verify conflicting names, permissions, disabled states and plugin load errors; distinguish standalone commands from provider helpers; separate public/private/owner metadata. Add startup and integration tests with fake transport; do not rely only on syntax checks.

Phase 2: extract core context, registry, dispatcher, policies and session lifecycle; preserve API contracts and stable plugin filenames via compatibility wrappers. Consolidate JID handling, logging and error response contracts.

Phase 3: migrate economy, gacha, premium, stickers, orders and moderation into cohesive modules; split large files by use case, not arbitrary line count; replace duplicated network/media code and audit dependencies. Inspect the nested anime scraper before enabling or moving it; it is not loaded by the flat loader today.

Phase 4: organize API, realtime and panel feature modules; split global CSS by design tokens and component responsibility; eliminate legacy artifacts only after usage verification. Build, typecheck and test every migration.

Phase 5: Docker/Termux installation smoke tests, real PostgreSQL integration and backup/restore, multi-session live connection, controlled WhatsApp client validation. Security audit remediation and release notes. No additional branches or production deployment during migration.

# Competitive product audit — 2026-11-29

## Public references
- Neko's Club: https://nekos.club/commands/ — indexed public catalog states 201 commands updated October 22, 2026; categories include economy (13), stickers (14), gacha (22), downloads (10), profiles (16), subbots (16), utilities (11), group administration (26), reactions (68), anime beta (1), UNO (4). These are advertised features, not a verified implementation or live account test. Private source unavailable.
- https://github.com/Neeraj-x0/X-Asena — src/plugins/menu.js, src/utils/logger.js; advertised per-command help, group setup, audit and monitoring.
- https://github.com/TobyG74/ChisatoBOT — src/commands/games/werewolf.ts, src/libs/werewolf/handlers/{lobby,day,night,flow}.ts, role cards and game localization; src/modules/handlers/message/message-logger.ts.
- https://github.com/BenhackDev/bhk-whatsapp-bot — src/cli/diagnostics.js, src/utils/logger.js, src/commands/menu.js; configurable technical log levels and advertised sound stickers.
- https://github.com/Tederby/Whatsapp-Multi-Bots — docs/COMMAND_DEVELOPMENT.md, lib/diagnostics.js, lib/middleware.js, lib/jidHelper.js; command contract and concurrency queue.
- Earlier inspected GataBot-MD and Ai-Hoshino menu code: metadata-driven categories, personalized headers, client fallback.

## Gap register (preliminary; verify actual command registration before claiming missing)
P0 Reliability: diagnose ingress, normalization, policy, provider and delivery separately; scoped test chats; typed failures, metrics and live acceptance.
P1 Product parity: command-specific help and examples; group feature toggles and message-count/inactivity reports; birthdays and relationship history; per-user language; sticker metadata defaults, pack descriptions, favorites and visibility; Gacha favorite ranks and sale/claim management. Existing OguriCap functions overlap; inventory aliases and behavior before adding duplicates.
P2 Games: UNO with private hands, reconnect-safe lobby/turn state and history; Werewolf with role cards and private actions; group-level opt-in, expiry and bounded state.
P2 Premium bot product: distinguish user premium from hosted premium bot instances. Neko Club advertises token registration, owner branding, group join settings and premium info. Design quotas, ownership, revocation and activation before charging; no real payments or external tokens yet.
P3 Media: reliable providers, search results, quality/format options, metadata, queue, rights-respecting downloads; native stickers with audio/pack only after real transport tests. No bypass of paid or restricted content.
P3 Community: public support, changelog, report workflow, docs/catalog and community announcements. Improve messages with reusable templates and actual screenshots from test chats.

Do not equate number of aliases with functionality count. No copying private implementations or proprietary assets. Use this inventory as backlog; prioritize regression and stable core before new features.

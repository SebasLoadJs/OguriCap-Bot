# OguriCap architecture — target, not current layout

## Decision
Retain a modular monolith (Node ESM bot/API plus separate Next.js panel and PostgreSQL). Avoid microservices, a framework rewrite, or a TypeScript migration all at once. Organize by domain with explicit dependencies. Adopt typed contracts incrementally via JSDoc/checkJs or TypeScript at stable boundaries.

```
OguriCap-Bot/
  src/
    bootstrap/             # startup, config, shutdown
    core/
      commands/            # registry, parser, dispatcher, context
      middleware/          # auth, permissions, throttling
      sessions/            # lifecycle, main bot, subbots
      events/              # event contracts
    modules/
      community/
      moderation/
      economy/
      gacha/
      stickers/
      premium/
      downloads/
      anime/
      tools/
      orders/
      contributions/
    adapters/
      whatsapp/            # Baileys serialization and transport
      providers/           # external APIs, timeouts, validation
      postgres/            # repositories, transaction boundaries
      storage/             # filesystem/media quotas
    presentation/
      whatsapp/            # shared renderers, buttons, fallback
      api/                 # routes and DTOs
      realtime/            # socket authorization/events
  frontend-next/           # panel remains separate during migration
  config/                  # non-secret defaults and schemas
  database/                # migrations, init SQL
  scripts/                 # operator scripts
  docs/                    # architecture, deployment, ADRs, releases
  test/                    # unit, integration, contracts
  index.js                 # compatibility entry point
```

Message → normalize identity/context → middleware → registry → command → domain use case → adapter → presentation response. Panel requests use authenticated routes and the same domain use cases, not duplicated business logic. Plugins remain compatible by stable filename IDs during migration; persist disabled-plugin keys and aliases. No command or session migration is implicit. Move pure modules first; extract adapters with contract tests; split bootstrap, serialization and large feature files last. Introduce explicit configuration, structured errors, provider budgets, cancellation, and dependency injection.

Runtime data remains external: Sessions/, storage/, logs/, tmp/, .config/, PostgreSQL volumes; never treat these as source. Do not delete keys, database data, or customer media. Backups require both PostgreSQL and file storage. Native WhatsApp delivery still needs live testing. CI and the security audit are release gates, not production uptime evidence.

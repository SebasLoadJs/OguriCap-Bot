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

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

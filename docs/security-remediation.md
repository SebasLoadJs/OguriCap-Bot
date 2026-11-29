# Security remediation baseline

Audit run 46220070374 (commit 6a02132): bot production 16 moderate, 57 high, 2 critical; panel production 5 moderate, 8 high, 1 critical. Counts are affected package entries, not independently confirmed exploitable bugs. The existing functional CI passed 260 tests.

The compatible candidate workflow produces lockfile and patch artifacts without running package lifecycle scripts or modifying the repository. Review the diff, audit improvement and compatibility before committing. No automatic major upgrades or merges.

Next.js needs a dedicated migration assessment; npm reports a major update. Baileys stays pinned pending protocol, session and actual device compatibility validation. A protobuf sticker-pack definition does not establish a supported send API; the pinned message-generation implementation does not expose a stickerPack builder in the inspected file.

# Community sticker catalog

Community publications are explicit copies of personal collections, scoped to the receiving bot account. The command publicarpack requires the exact consent token PUBLICAR

- publicarpack: submit a snapshot of a collection; pending by default.
- catalogostickers, mispaquetes: browse approved packages or your own submissions.
- descargarpack, importarpack: download approved ZIP or import into your private library.
- retirarpack: remove your own publication.
- revisarpacks, verpack, aprobarpack, rechazarpack: bot-owner moderation only. Preview pending content privately before approving.

The catalog uses small JSON metadata and separate ZIP archives under storage/sticker-catalog, not public media directories. Limits: 64 active or pending packs globally, 64 MiB of archive bytes globally, two publications per owner per bot, ten results per search. No automatic approvals or public web endpoints. Moderation authorization is enforced by the command handler; library methods are internal, not exposed as routes. Explicit approval is a human moderation decision, not automated detection of prohibited content. Revocation prevents new downloads; previously obtained copies cannot be recalled. Sticker EXIF and filenames/names may contain creator information; publishing requires explicit consent and rights to distribute. Single-process writer only; back up storage separately from PostgreSQL.

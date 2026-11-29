# Baileys migration candidate — 2026-11-29

Current production dependency remains GataNina-Li/Baileys 36273665da8fa8a0dd9e6e1fc5488ecd158525f3 (7.0.5, CommonJS). Candidate Yudzxml/Baileys 68cd37932048a0b1ebf70d6f05fd84326b7d1d7e (7.7.0, ESM, MIT) inspected at exact commit.

Source evidence:
- lib/Socket/socket.js:613–620: requestPairingCode(phoneNumber, customPairingCode) supports exactly eight characters, random default; old Gata code defaults to ABCD1234. Preserve explicitly chosen custom code, never silently substitute or treat a fixed default as necessary.
- lib/Socket/messages-send.js:1417 onward: sendAudioSticker builds nested soundStickerMessage.message.stickerMessage.audioMessage and relays after two media uploads. Source implementation is not proof of recipient playback. Check Ogg/Opus limits and actual sender/receiver clients before exposure.
- lib/Utils/messages.js:267 onward and 995: sticker-pack encrypted upload and thumbnail. Validate archive format, limits and delivery.
- lib/index.js: named exports and ESM default makeWASocket; additional VoIP and MessageBuilder exports. Existing OguriCap store.js/index.js destructure legacy default namespace; do not blindly replace dependencies.
- package.json: native whatsapp-rust-bridge, libsignal 6, protobufjs 7, audio-decode; review provenance, audit, prebuilt platform support and transitive dependency versions. Node engine declaration alone is not proof of platform compatibility.

Initial offline experiment: isolated GitHub-hosted job, pinned commits, no credentials, no sessions, no deploy, no repository write permission, lifecycle scripts disabled. Imports and basic codec round trips only; npm audit may fail, native module install/import may fail with scripts disabled. No production lockfile changes. The module-contract helper is a preparatory compatibility layer, not yet wired into runtime. The sound sticker probe recognizes both wrapper names without enabling send.

Release gates: dependency audit and reproducible lockfile; real export inventory and adapter migration; unit/integration tests; synthetic auth state roundtrip; isolated disposable WhatsApp test account custom pairing and QR, reconnect and subbot, JID/LID mapping, groups and ordinary commands; real stickers, interactive, polls, albums and sound playback tests on supported clients. Never load real auth data into candidate CI. Backup sessions offline before any eventual migration; no concurrent access to a session directory by two engines. Main and active deployments stay unchanged. No claim of live transport or account safety until acceptance.

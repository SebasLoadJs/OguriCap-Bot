# Personal Sticker Library

Available commands: guardasticker (reply to a sticker; optional name | collection), misstickers [collection], enviarsticker <id>, borrarsticker <id>, crearcoleccion <name>, colecciones.

The owner is derived from authenticated WhatsApp message metadata (bot account + sender), not command text. Existing group and private-chat policy remains in effect. Explicit send/list commands respond in the requesting chat, so group participants can see those responses.

Each owner can store 20 stickers, 5 collections and 6 MiB of sticker binary data. The server cap is 256 MiB of JSON files and 512 owner files. Files use atomic rename and process-local serialized writes. Docker's existing storage bind mount persists them. Back up storage separately from PostgreSQL. This is single-process storage; do not share the directory between independent writers. LID and phone JID identities are distinct until a trusted mapping is available.

Collections are internal OguriCap organization, not native WhatsApp sticker-pack delivery. Native pack transport and premium quotas are not implemented.

## Advanced collection management

Commands: buscarsticker <name>, renombrarsticker <id> | <name>, moversticker <id> | <collection>, renombrarcoleccion <old> | <new>, borrarcoleccion <name>, exportarcoleccion <name>. The default Favoritos collection is protected. Nonempty collections cannot be deleted; move or remove entries first. Exports are ZIP archives containing numbered WebP files and a versioned manifest without internal owner IDs. Export is available only in private chat where the existing bot access policy permits it. Native WhatsApp pack delivery is not implemented.

## Import and sharing

Reply to an OguriCap ZIP in an authorized private chat with importarcoleccion [name]. The narrow ZIP reader accepts the exported v1 format only, verifies file hashes and WebP metadata, limits actual decompression output, never extracts to disk, and rejects unexpected filenames, encrypted entries and extra files. All accepted items are committed together, with duplicate content skipped and quotas enforced. Sharing is explicit: send your exported ZIP to another person, who imports it into their own library. The archive is not signed; its checksums detect corruption, not authorship or trust. Native pack delivery and a public catalog remain unimplemented.

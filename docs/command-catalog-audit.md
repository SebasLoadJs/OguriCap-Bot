# Auditoría del catálogo de plugins y comandos — Fase 4

Total de archivos en `plugins/*.js`: **170**

| Estado | Cantidad | Criterio |
|---|---:|---|
| PASS | 35 | Cubierto por pruebas unitarias en `test/*.test.mjs` sin errores estáticos |
| BLOCKED | 58 | Depende de proveedor HTTP externo o binario `ffmpeg` en runtime |
| NO TEST | 77 | Sintaxis e imports locales verificados; sin prueba unitaria dedicada |
| FAIL | 0 | Import local roto o RegExp con estado (`g`/`y`) detectado |

- Colisiones exactas de alias entre archivos: **0**
- Imports relativos rotos: **0**
- Expresiones `handler.command` con flags con estado (`g`/`y`): **0**

## Inventario completo de plugins

| Archivo | Categoría(s) | Permisos / Hooks | Comandos / Aliases (muestra) | Proveedor / Media | Estado |
|---|---|---|---|---|---|
| `_allfake.js` | — | all | — | HTTP/API | **BLOCKED** |
| `_antibots.js` | group | admin, before | `antibot`, `antibots` | local | **NO TEST** |
| `_antilink.js` | — | público | — | HTTP/API | **BLOCKED** |
| `_infomessage.js` | — | before | — | HTTP/API | **BLOCKED** |
| `_level.js` | — | before | — | local | **NO TEST** |
| `_options.js` | nable | group | `welcome`, `bienvenida`, `modoadmin`, `onlyadmin`, `nsfw` (+9) | local | **NO TEST** |
| `_templateResponse.js` | — | público | — | local | **NO TEST** |
| `_userPrem.js` | — | público | — | local | **PASS** |
| `_validCommand.js` | — | público | — | local | **NO TEST** |
| `_welcome.js` | — | before | — | HTTP/API | **BLOCKED** |
| `anime-buscar.js` | anime | público | `anime`, `animesel`, `animeeps`, `animewatch`, `animedl` | HTTP/API | **BLOCKED** |
| `anime-infoanime.js` | anime | group | `infoanime` | HTTP/API | **BLOCKED** |
| `anime-pokedex.js` | fun | group | `pokedex` | HTTP/API | **BLOCKED** |
| `anime-ppcp.js` | anime | group | `ppcp`, `ppcouple` | HTTP/API | **BLOCKED** |
| `anime-reactions.js` | anime | group | `angry`, `enojado`, `bath`, `bañarse`, `bite` (+98) | HTTP/API | **PASS** |
| `anime-waifu.js` | anime | group | `waifu` | HTTP/API | **BLOCKED** |
| `aportes.js` | tools | público | `addaporte`, `aportes`, `myaportes`, `organizaraportes`, `syncaportes` | ffmpeg | **PASS** |
| `downloads-igfb.js` | descargas | group | `instagram`, `ig`, `facebook`, `fb` | HTTP/API | **BLOCKED** |
| `downloads-imagen.js` | descargas | público | `imagen`, `image` | HTTP/API | **BLOCKED** |
| `downloads-mediafire.js` | descargas | group, premium | `mf`, `mediafire` | HTTP/API | **BLOCKED** |
| `downloads-mega.js` | descargas | group | `mega`, `mg` | local | **NO TEST** |
| `downloads-modapk.js` | descargas | group, premium | `apk`, `modapk`, `aptoide` | local | **NO TEST** |
| `downloads-pinterest.js` | download | group | `pinterest`, `pin` | HTTP/API | **BLOCKED** |
| `downloads-play.js` | descargas | group | `play`, `yta`, `ytmp3`, `play2`, `ytv` (+3) | HTTP/API, ffmpeg | **PASS** |
| `downloads-spotify.js` | download | público | `spotify`, `splay` | HTTP/API | **BLOCKED** |
| `downloads-tiktoks.js` | downloader | group | `tiktok`, `tt`, `tiktoks`, `tts` | HTTP/API | **PASS** |
| `downloads-twitter.js` | download | group | `x`, `twitter`, `xdl` | HTTP/API | **BLOCKED** |
| `downloads-yts.js` | descargas | group | `ytbuscar`, `ytsearch`, `yts` | local | **NO TEST** |
| `fun-afktime.js` | — | público | — | local | **NO TEST** |
| `fun-fun.js` | fun | group | — | local | **NO TEST** |
| `gacha-claim.js` | gacha | group | `claim`, `c`, `reclamar` | local | **PASS** |
| `gacha-delchar.js` | gacha | group | `delchar`, `deletewaifu`, `delwaifu` | HTTP/API | **BLOCKED** |
| `gacha-ginfo.js` | gacha | group | `ginfo`, `gachainfo`, `infogacha` | HTTP/API | **BLOCKED** |
| `gacha-giveallharem.js` | gacha | group, before | `giveallharem` | HTTP/API | **PASS** |
| `gacha-harem.js` | anime | group | `harem`, `waifus`, `claims` | HTTP/API | **BLOCKED** |
| `gacha-regalar.js` | gacha | group | `givewaifu`, `givechar`, `regalar` | HTTP/API | **PASS** |
| `gacha-robwaifu.js` | gacha | group | `robwaifu`, `robarwaifu` | HTTP/API | **BLOCKED** |
| `gacha-rollwaifu.js` | gacha | group | `rollwaifu`, `rw`, `roll` | HTTP/API | **BLOCKED** |
| `gacha-serielist.js` | gacha | group | `serielist`, `slist`, `animelist`, `animeinfo`, `serieinfo` (+1) | HTTP/API | **BLOCKED** |
| `gacha-setclaim.js` | gacha | group | `setclaimmsg`, `setclaim`, `delclaimmsg`, `resetclaimmsg` | HTTP/API | **BLOCKED** |
| `gacha-setfav.js` | gacha | group | `setfav`, `wfav`, `favtop`, `favoritetop`, `favboard` (+2) | HTTP/API | **BLOCKED** |
| `gacha-topwaifus.js` | gacha | group | `waifusboard`, `waifustop`, `topwaifus`, `wtop` | HTTP/API | **BLOCKED** |
| `gacha-trade.js` | gacha | group, before | `trade`, `intercambiar` | HTTP/API | **PASS** |
| `gacha-vote.js` | gacha | group | `votar`, `vote` | HTTP/API | **BLOCKED** |
| `gacha-winfo.js` | gacha | group | `charinfo`, `winfo`, `waifuinfo`, `charimage`, `waifuimage` (+6) | HTTP/API | **BLOCKED** |
| `gacha-wshop.js` | gacha | group | `sell`, `vender`, `removesale`, `removerventa`, `haremshop` (+5) | HTTP/API | **PASS** |
| `group-add.js` | group | group, botAdmin | `add`, `agregar`, `añadir` | HTTP/API | **BLOCKED** |
| `group-admins.js` | grupo | group, customPrefix | `/^(admins\|@admins\|dmins)$/i` | HTTP/API | **BLOCKED** |
| `group-banchat.js` | grupo | admin | `bot` | local | **NO TEST** |
| `group-community-events.js` | grupo | group, admin | `encuesta`, `poll`, `evento`, `event` | local | **PASS** |
| `group-delete.js` | grupo | group, admin, botAdmin | `del`, `delete` | local | **NO TEST** |
| `group-demote.js` | grupo | group, admin, botAdmin | `demote`, `degradar` | local | **NO TEST** |
| `group-hidetag.js` | grupo | group, admin | `hidetag`, `notificar`, `notify`, `tag` | local | **NO TEST** |
| `group-inactivos.js` | grupo | group, admin, botAdmin | `inactivos`, `fantasmas`, `kickinactivos`, `kickfantasmas` | local | **NO TEST** |
| `group-infogrupo.js` | grupo | group | `infogrupo`, `gp` | HTTP/API | **BLOCKED** |
| `group-kick.js` | grupo | group, admin, botAdmin | `kick`, `echar`, `hechar`, `sacar`, `ban` | local | **NO TEST** |
| `group-kicknum.js` | — | group, admin, botAdmin | `kicknum`, `listnum`, `listanum` | local | **NO TEST** |
| `group-linea.js` | owner | group | `listonline`, `online`, `linea`, `enlinea` | HTTP/API | **BLOCKED** |
| `group-link.js` | grupo | group, botAdmin | `link`, `enlace` | HTTP/API | **BLOCKED** |
| `group-promote.js` | grupo | group, admin, botAdmin | `promote`, `promover` | local | **NO TEST** |
| `group-revoke.js` | grupo | group, admin, botAdmin | `revoke`, `restablecer` | HTTP/API | **BLOCKED** |
| `group-setgp.js` | grupo | group, admin, botAdmin | `gpbanner`, `groupimg`, `gpdesc`, `groupdesc`, `gpname` (+1) | local | **NO TEST** |
| `group-setprimary.js` | grupo | group, admin | `setprimary` | local | **PASS** |
| `group-settings.js` | grupo | admin, botAdmin | `open`, `close`, `abrir`, `cerrar` | local | **NO TEST** |
| `group-setwelcome.js` | group | group, admin | `setgp`, `setwelcome`, `setbye`, `testwelcome`, `testbye` | HTTP/API | **BLOCKED** |
| `group-tagall.js` | group | group, admin | `todos`, `invocar`, `tagall` | local | **NO TEST** |
| `group-warns.js` | — | group, admin, botAdmin | `advertencia`, `warn`, `addwarn`, `delwarn`, `unwarn` (+2) | HTTP/API | **BLOCKED** |
| `main-canal.js` | info | público | `canal`, `channel` | local | **PASS** |
| `main-info.js` | main | público | `suggest`, `sug`, `report`, `reportar`, `invite` (+6) | HTTP/API | **BLOCKED** |
| `main-menu.js` | main | público | `menu`, `menú`, `help`, `allmenu`, `ayuda` | HTTP/API | **PASS** |
| `main-ping.js` | info | público | `ping`, `p` | local | **PASS** |
| `main-status.js` | info | público | `estado`, `status` | local | **NO TEST** |
| `nsfw-rule34.js` | nsfw | group, premium | `r34`, `rule34`, `rule`, `danbooru`, `dbooru` (+2) | HTTP/API | **BLOCKED** |
| `nsfw-xnxx.js` | download | group, before | `xnxxsearch`, `xnxxdl`, `xnxx` | HTTP/API | **BLOCKED** |
| `nsfw-xvideos.js` | download | group, before | `xvideos`, `xvsearch`, `xvideosdl`, `xvid` | HTTP/API | **BLOCKED** |
| `owner-addremove.js` | owner | rowner | `addcoin`, `addxp`, `addprem`, `delprem`, `listprem` | local | **PASS** |
| `owner-antiprivado.js` | owner | owner | `/^(antiprivado\|anti-privado)$/i` | local | **NO TEST** |
| `owner-autoadmin.js` | owner | group | `autoadmin` | local | **NO TEST** |
| `owner-backup.js` | owner | público | `backup`, `copia`, `resetuser`, `resetear`, `jadibot` (+1) | local | **NO TEST** |
| `owner-banned.js` | mods | público | `banned`, `unban`, `block`, `unblock`, `banlist` (+1) | local | **NO TEST** |
| `owner-botallow.js` | owner | owner, before | `/^(botallow\|permitirbot\|botspermitidos)$/i` | local | **NO TEST** |
| `owner-clear.js` | owner | rowner | `delai`, `dsowner`, `cleartmp`, `vaciartmp` | local | **PASS** |
| `owner-config.js` | owner | owner | `config` | local | **NO TEST** |
| `owner-exec.js` | owner | customPrefix | `/(?:)/i` | local | **NO TEST** |
| `owner-exec2.js` | owner | customPrefix | — | local | **NO TEST** |
| `owner-plugins.js` | owner | owner | `plugin`, `plugins` | local | **PASS** |
| `owner-prefix.js` | owner | público | `prefix` | local | **NO TEST** |
| `owner-restart.js` | owner | público | `restart`, `reiniciar` | local | **NO TEST** |
| `owner-savefiles.js` | owner | público | `saveplugin`, `savefile`, `deletefile`, `getplugin` | local | **NO TEST** |
| `owner-subbot-capacity.js` | owner | owner | `/^(subbotcap\|subbotscap\|capacidadsubbots\|capsubbots)$/i` | local | **NO TEST** |
| `owner-subbot-config.js` | owner | owner | `/^(subbotconfig\|sbconfig)$/i` | local | **NO TEST** |
| `owner-update.js` | owner | rowner | `update`, `fix`, `actualizar` | local | **PASS** |
| `panel-control.js` | owner | público | `botglobal`, `setoffmsg` | local | **NO TEST** |
| `panel-info.js` | info | público | `panel`, `panelweb`, `dashboard`, `panelhelp`, `ayudapanel` | HTTP/API | **BLOCKED** |
| `panel-notify.js` | tools | público | `panelreport`, `panelreportar`, `panelreporte`, `panelsugerir`, `panelsuggest` (+1) | local | **NO TEST** |
| `panel-registro.js` | tools, panel | público | `reg`, `registro`, `register`, `miregistro`, `myregister` (+7) | HTTP/API | **BLOCKED** |
| `panel-stats.js` | owner, info | público | `panelstats`, `estadisticas`, `botstatus`, `statusbot`, `gruposlista` (+1) | HTTP/API | **BLOCKED** |
| `pedidos.js` | tools | before | `pedido`, `pedir`, `pedidos`, `listpedidos`, `mispedidos` (+26) | local | **NO TEST** |
| `profile-lboard.js` | rpg | group | `lboard`, `topex`, `lb` | local | **NO TEST** |
| `profile-levelup.js` | rpg | group | `nivel`, `lvl`, `level`, `levelup` | local | **NO TEST** |
| `profile-marry.js` | profile | público | `marry`, `casarse` | local | **NO TEST** |
| `profile-pfp.js` | sticker | público | `pfp`, `getpic` | HTTP/API | **BLOCKED** |
| `profile-profile.js` | rg | group | `profile`, `perfil`, `perfíl` | HTTP/API | **PASS** |
| `profile-serprem.js` | rg | público | `vip`, `premium`, `prem` | local | **PASS** |
| `profile-setmeta.js` | tools | group | `setmeta`, `delmeta` | local | **NO TEST** |
| `profile-setprofile.js` | rg | group | `setprofile`, `setbirth`, `delbirth`, `setgenre`, `setgenero` (+6) | HTTP/API | **BLOCKED** |
| `rpg-adventure.js` | rpg | group | `adventure`, `aventura` | local | **NO TEST** |
| `rpg-balance.js` | rpg | group | `bal`, `balance`, `bank` | local | **NO TEST** |
| `rpg-baltop.js` | rpg | group | `baltop`, `eboard`, `economyboard` | local | **NO TEST** |
| `rpg-casino.js` | economy | group | `apostar`, `casino` | local | **NO TEST** |
| `rpg-coffer.js` | economía | group | `coffer`, `cofre`, `abrircofre`, `cofreabrir` | local | **NO TEST** |
| `rpg-coinflip.js` | economy | group | `cf`, `suerte`, `coinflip`, `flip` | local | **NO TEST** |
| `rpg-crime.js` | economy | group | `crimen`, `crime` | local | **NO TEST** |
| `rpg-daily.js` | rpg | group | `daily`, `diario` | local | **PASS** |
| `rpg-deposit.js` | rpg | group | `deposit`, `depositar`, `d`, `dep` | local | **PASS** |
| `rpg-dungeon.js` | rpg | group | `dungeon`, `mazmorra` | local | **NO TEST** |
| `rpg-einfo.js` | rpg | público | `einfo`, `economyinfo` | local | **NO TEST** |
| `rpg-fishing.js` | rpg | group | `pescar`, `fish` | local | **NO TEST** |
| `rpg-givecoins.js` | rpg | group | `pay`, `coinsgive`, `givecoins` | local | **PASS** |
| `rpg-heal.js` | rpg | group | `heal`, `curar` | local | **NO TEST** |
| `rpg-hunt.js` | rpg | group | `cazar`, `hunt` | local | **NO TEST** |
| `rpg-mine.js` | economy | group | `minar`, `miming`, `mine` | local | **NO TEST** |
| `rpg-monthly.js` | rpg | group | `monthly`, `mensual` | local | **PASS** |
| `rpg-roulette.js` | economy | group | `ruleta`, `roulette`, `rt` | local | **NO TEST** |
| `rpg-slot.js` | rpg | group | `slot` | local | **NO TEST** |
| `rpg-slut.js` | rpg | group | `slut`, `protituirse` | local | **NO TEST** |
| `rpg-steal.js` | rpg | group | `robar`, `steal`, `rob` | local | **NO TEST** |
| `rpg-weekly.js` | rpg | group | `weekly`, `semanal` | local | **PASS** |
| `rpg-withdraw.js` | rpg | group | `withdraw`, `retirar`, `with` | local | **PASS** |
| `rpg-work.js` | economy | group | `w`, `work`, `chambear`, `chamba`, `trabajar` | local | **PASS** |
| `sockets-botlist.js` | serbot | público | `botlist`, `listbots`, `listbot`, `bots`, `sockets` (+1) | HTTP/API | **BLOCKED** |
| `sockets-editsub.js` | socket | público | `setpfp`, `setimage`, `setstatus`, `setbio`, `setusername` (+1) | HTTP/API | **BLOCKED** |
| `sockets-serbot.js` | serbot | público | `qr`, `code` | local | **PASS** |
| `sockets-setbanner.js` | serbot | público | `setbanner`, `setbotbanner`, `delbanner`, `deletebanner` | local | **NO TEST** |
| `sockets-seticon.js` | serbot | público | `seticon`, `setboticon` | local | **NO TEST** |
| `sockets-setimagen.js` | serbot | público | `setimagen` | local | **NO TEST** |
| `sockets-setname.js` | serbot | público | `setname`, `setbotname` | local | **NO TEST** |
| `sockets-setowner.js` | serbot | público | `setowner`, `setbotowner`, `hideowner`, `ownerprivacy` | local | **NO TEST** |
| `sockets-setprefix.js` | serbot | público | `setprefix` | local | **NO TEST** |
| `sockets-setvid.js` | serbot | público | `setvid` | local | **NO TEST** |
| `sockets-sockets.js` | socket | público | `self`, `public`, `join`, `salir`, `leave` (+2) | local | **NO TEST** |
| `tools-cal.js` | tools | group | `cal`, `calc`, `calcular`, `calculadora` | local | **NO TEST** |
| `tools-chagpt.js` | tools | group | `gemini`, `bard`, `openai`, `dalle`, `flux` (+6) | HTTP/API | **PASS** |
| `tools-command-search.js` | tools | público | `buscarcomando` | local | **PASS** |
| `tools-fetch.js` | tools | público | `fetch`, `get` | HTTP/API | **BLOCKED** |
| `tools-files.js` | tools | público | `file`, `doc`, `pdf`, `zip`, `unzip` | local | **NO TEST** |
| `tools-gitclone.js` | github | group | `gitclone` | HTTP/API | **BLOCKED** |
| `tools-google.js` | — | group | `google` | HTTP/API | **BLOCKED** |
| `tools-hd.js` | tools | público | `hd`, `remini`, `enhance` | local | **NO TEST** |
| `tools-inspectador.js` | tools | público | `nuevafotochannel`, `nosilenciarcanal`, `silenciarcanal`, `noseguircanal`, `seguircanal` (+9) | HTTP/API | **BLOCKED** |
| `tools-ip.js` | owner | público | `ip` | HTTP/API | **BLOCKED** |
| `tools-letra.js` | fun | público | `letra`, `style` | local | **NO TEST** |
| `tools-lid.js` | tools | group | `lid`, `mylid` | local | **NO TEST** |
| `tools-lyrics.js` | tools | público | `lyrics` | HTTP/API | **BLOCKED** |
| `tools-npmjs.js` | tools | público | `npmdownloader`, `npmjs`, `npmdl`, `npm` | HTTP/API | **BLOCKED** |
| `tools-readviewonce.js` | tools | premium | `readviewonce`, `read`, `readvo` | local | **NO TEST** |
| `tools-say.js` | tools | group | `say`, `decir` | local | **NO TEST** |
| `tools-ssweb.js` | tools | group | `ssweb`, `ss` | HTTP/API | **BLOCKED** |
| `tools-sticker-catalog.js` | sticker | público | `publicarpack`, `catalogostickers`, `mispaquetes`, `descargarpack`, `importarpack` (+5) | local | **PASS** |
| `tools-sticker-library.js` | sticker | público | `guardasticker`, `misstickers`, `enviarsticker`, `borrarsticker`, `crearcoleccion` (+8) | ffmpeg | **PASS** |
| `tools-sticker.js` | sticker | público | `s`, `sticker` | ffmpeg | **PASS** |
| `tools-stickers.js` | sticker | público | `brat`, `bratv`, `emojimix`, `qc`, `take` (+2) | HTTP/API, ffmpeg | **PASS** |
| `tools-syntax.js` | tools | rowner | `syntax`, `detectar`, `errores` | local | **NO TEST** |
| `tools-tenor.js` | tools | público | `tenorsearch`, `tenor` | HTTP/API | **BLOCKED** |
| `tools-toimg.js` | tools | público | `toimg`, `jpg`, `img` | local | **NO TEST** |
| `tools-translate.js` | tools | group | `translate`, `traducir`, `trad` | local | **NO TEST** |
| `tools-uploader.js` | tools | público | `tourl`, `catbox` | HTTP/API | **BLOCKED** |
| `tools-wagroups.js` | search | público | `wagroups` | HTTP/API | **BLOCKED** |
| `tools-whatmusic.js` | tools | group | `whatmusic`, `shazam` | HTTP/API | **BLOCKED** |
| `tools-wikipedia.js` | tools | group | `wiki`, `wikipedia` | HTTP/API | **BLOCKED** |

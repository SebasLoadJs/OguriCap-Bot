# Presupuesto de rendimiento y recursos — Fase 5 (2026-12-01)

## 1. Límites aplicados en runtime

| Componente | Antes | Después | Justificación |
|---|---|---|---|
| `index.js` (`defaultQueryTimeoutMs`) | `0` (sin límite) | `resolveWaQueryTimeoutMs(process.env.WA_QUERY_TIMEOUT_MS)` (`60000` ms por defecto, rango `10000..180000` ms) | Evita consultas Baileys colgadas indefinidamente |
| `plugins/sockets-serbot.js` (`defaultQueryTimeoutMs`) | `0` (sin límite) | `resolveWaQueryTimeoutMs(process.env.WA_QUERY_TIMEOUT_MS)` (`60000` ms por defecto) | Igual protección para sesiones subbot |
| `index.js` (`msgRetryCounterCache`, `userDevicesCache`) | `NodeCache` sin `maxKeys` | `maxKeys: 5000` (`stdTTL: 3600` / `1800`) | Acota retención de memoria bajo tráfico sostenido |
| `plugins/sockets-serbot.js` (`msgRetryCache`) | `new NodeCache()` sin TTL ni límite | `stdTTL: 1800, checkperiod: 300, maxKeys: 1000` | Evita fuga de caché por cada sesión subbot |
| `plugins/sockets-serbot.js` (`__subbotSessionDirCache`) | `Map` sin límite de entradas | `setBoundedTtlEntry` (`maxEntries: 500, ttlMs: 30000`) | Acota caché de resolución de directorios |
| `src/core/commands/message-queue.js` (`acquireMessageTurn`) | Ya acotado | `maxWaiting: 100`, `timeoutMs: 30000` por socket | Backpressure FIFO sin crecimiento anómalo |

## 2. Benchmark reproducible (`node scripts/benchmark-runtime.mjs`)

Ejecutado en el host de trabajo observado (`6` vCPU, `11960` MiB RAM total, `0` MiB swap, Node `v24.22.3`):

- Duración total: `108.43 ms`
- Parseo + matching de comandos: `5000 / 5000`
- Carga sintética de `20` subbots con cola acotada (`maxWaiting: 3`): `80` turnos aceptados, `40` rechazados por backpressure (`MESSAGE_QUEUE_FULL`)
- Tamaño acotado de caché TTL/NodeCache tras `1000` inserciones: `Map = 500`, `NodeCache = 1000`
- Memoria: `RSS 48.82 -> 61.57 MB`, `HeapUsed 5.13 -> 5.97 MB`
- Event-loop lag (`resolution: 10 ms`): `p50 = 10.658 ms`, `p95 = 10.658 ms`, `p99 = 10.658 ms`, `max = 10.658 ms`

## 3. Presupuesto operativo sugerido por perfil de VPS

- **VPS mínima (README: 2 GB RAM, 1–2 vCPU):** reservar `512 MB` para OS/PostgreSQL y `~250–350 MB` para proceso principal + Panel API; limitar subbots activos simultáneos mediante `lib/subbot-capacity.js` (no superar `8–12` subbots según carga multimedia).
- **Host de desarrollo/staging observado (~12 GB RAM, 6 vCPU, 0 swap):** margen amplio para bot + panel + PostgreSQL, manteniendo límites `maxKeys` y `WA_QUERY_TIMEOUT_MS` activos para evitar picos OOM al no haber swap.

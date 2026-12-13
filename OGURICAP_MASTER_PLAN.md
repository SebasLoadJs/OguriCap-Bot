# OguriCap Bot — Plan maestro de ingeniería y estabilización v2.1.0

> Handoff para Gemini CLI, Codex u otro agente con acceso al repositorio y terminal.
> Revisión 3 — 13 de diciembre de 2026. Actualiza el transporte oficial, el diseño por plugin, Oguri Music y la investigación competitiva. Conserva la preparación de Agent Skills (Fase -1).
> Punto de transferencia: 29 de noviembre de 2026. Este documento es un plan ejecutable, no una certificación de estabilidad ni una autorización de despliegue.

## 1. Misión

Entregar un bot de WhatsApp multidispositivo estable, mantenible, seguro y agradable de utilizar, con subbots, panel de administración web y comandos funcionales. Priorizar reparar y verificar lo existente antes de añadir características. No reescribir el proyecto sin una justificación demostrable. El resultado se debe validar mediante pruebas reales y reproducibles, no por el número de commits.

## 2. Contexto y punto de partida

- Repositorio: https://github.com/SebasLoadJs/OguriCap-Bot
- Rama de trabajo: `dev`; versión declarada: `2.1.0`.
- Último commit confirmado durante el handoff: `358637d5db826a29cf4ff33051ddf8cdcee078d1`.
- Última comparación confirmada: `dev` 59 commits por delante de `main`, 0 por detrás. Base `main`: `d3cf014ae92519e874bc77cb5219de6f09c8de61`. Volver a comprobar; estos datos pueden cambiar.
- Stack: Node.js ESM, Baileys, Express/servicios HTTP y Socket.IO, PostgreSQL, Next.js/React/TypeScript, ffmpeg, Docker y GitHub Actions.
- Transporte declarado en `dev/package.json`, comprobado el 13/12/2026: `baileys` oficial de WhiskeySockets, versión exacta `7.0.0-rc14`. Esto no certifica la versión desplegada ni la compatibilidad live. El fork GataNina-Li (commit `36273665da8fa8a0dd9e6e1fc5488ecd158525f3`) es histórico, no la dependencia objetivo. Conservar upstream y evaluar una actualización compatible con VoIP mediante pruebas aisladas.
- Candidato evaluado históricamente: `Yudzxml/Baileys`, commit `68cd37932048a0b1ebf70d6f05fd84326b7d1d7e`. La compatibilidad final no está demostrada. Comparar también opciones mantenidas y upstream si corresponde.
- Último estado observado de Vercel en el commit del handoff: pendiente; varios commits previos con fallo. Sin registros de compilación accesibles en la sesión anterior.
- El registro histórico `docs/stability-repair-log.md` menciona un baseline de 316 pruebas aprobadas antes de los últimos cambios. No equivale al estado actual. No se ejecutaron/verificaron las nuevas pruebas de las últimas rondas desde el entorno anterior.

### Documentación que se debe leer primero

`README.md`, `docs/architecture.md`, `docs/repository-audit.md`, `docs/stability-repair-log.md`, `docs/baileys-migration.md`, `docs/dependency-security.md`, `docs/security-remediation.md`, `docs/reviewed-dependency-candidates.md`, `docs/competitive-product-audit.md`, `docs/message-design-and-logging.md`, `docs/releases/v2.1.0.txt`, `package.json`, `frontend-next/package.json`, `.github/workflows/ci.yml`. Confirmar existencia y actualidad; inspeccionar también `AGENTS.md` y `GEMINI.md` si existen.

### Reglas no negociables

- Trabajar en `dev` o en ramas de reparación basadas en `dev` si hace falta aislamiento. Nunca hacer merge a `main`, publicar release, desplegar en producción ni usar force-push sin autorización explícita.
- Conservar el pairing personalizado de ocho caracteres y su UX; no imponer un código fijo ni eliminar la alternativa QR. Validar en el transporte real.
- No exponer, copiar a herramientas externas ni registrar tokens, QR reales, códigos de pairing, claves JWT, `.env`, credenciales de sesión o datos personales. Usar fixtures sintéticos en CI. No usar sesiones reales para experimentar con dependencias.
- Conservar sesiones y datos; no realizar borrados, migraciones irreversibles, `logout` masivo ni operaciones destructivas. Usar copias y un plan de recuperación para toda prueba de integración.
- No cambiar estilo visual acordado sin motivo. Los mensajes deben ser humanos, breves, claros y con identidad OguriCap; los datos de conexión deben corresponder al nombre real de la cuenta vinculada, no a un nombre fijo inventado.
- No prometer ausencia total de errores. Documentar pruebas ejecutadas, resultados, limitaciones y pendientes; no inventar evidencias.
- No gastar recursos ni incorporar servicios de pago, dependencias pesadas o nuevos proveedores sin justificar su coste, seguridad y mantenimiento.
- Respetar términos de los servicios, privacidad y consentimiento de usuarios. No implementar evasiones de controles, spam o accesos no autorizados.

## 3. Inventario de avances a revalidar (implementado ≠ probado)

| Área | Estado heredado | Evidencia / revisión necesaria |
|---|---|---|
| Modularización, catálogo y dispatch de comandos | Implementaciones existentes | Revisar colisiones, carga de plugins, permisos y errores reales |
| Seguridad del panel y sockets | Implementaciones existentes | Revisar toda ruta y autorización, no solo aliases cubiertos |
| Política de plugins y persistencia | Implementaciones existentes | PostgreSQL real y concurrencia |
| Economía, gacha, premium, eventos, stickers | Implementaciones existentes | Integridad, casos límite y flujos reales |
| QR y pairing principal | Cambios registrados | 09e0fba, 48d595f |
| Expiración y estados de subbots | Cambios registrados | 4eb102b, 55f18e5, 7228895 |
| Captura de eventos de arranque | Cambios registrados | eabc237, d52fbf0, 0592b03, 6d411c4 |
| Bloqueo de sesiones | Cambios registrados | 06e9cd7, eebf9de, 1785c51, 0d2410b, 90a8174, 358637d |
| Cierre ordenado | Pendiente | SIGINT/SIGTERM, DB, sesiones, temporizadores |
| Vercel / CI actual | No verificado | Obtener logs y reproducir |
| Baileys oficial | Declarado en dev (`7.0.0-rc14`); live no validado | Exportaciones, seguridad, pairing, sesiones y prueba en cuenta aislada |

## 4. Protocolo de ejecución del agente

Para cada tarea: (1) inspeccionar código, documentación y git diff; (2) formular hipótesis y reproducir defecto; (3) definir criterio de aceptación y agregar prueba que falle cuando sea viable; (4) aplicar el cambio mínimo coherente; (5) ejecutar prueba focalizada, regresiones y revisiones de seguridad; (6) revisar el diff; (7) actualizar bitácora y hacer commit atómico si el entorno lo permite. No desactivar pruebas, esconder errores, ignorar fallos de build ni degradar seguridad para lograr un resultado verde.

Antes de modificar: `git status --short`, `git branch --show-current`, `git fetch origin`, `git log -10 --oneline`, `git diff origin/main...HEAD --stat`. Respetar cambios locales del usuario; no resetearlos. Revisar las instrucciones y scripts del proyecto antes de ejecutarlos. Si un test depende de servicios externos, separar pruebas offline y live.

Estados para la bitácora: PENDIENTE / EN CURSO / IMPLEMENTADO SIN VALIDAR / VALIDADO / BLOQUEADO. Solo marcar VALIDADO con evidencia reproducible. Si algo se bloquea, documentar por qué y avanzar otra tarea independiente, sin fingir que pasó. Mantener `docs/stability-repair-log.md` o una bitácora nueva si el archivo existente no es adecuado.

## 5. Fases y entregables

**Antes de la Fase 0:** ejecutar la Fase -1 de la sección 6 (instalación, comprobación y activación de skills).

### Fase 0 — Recuperar baseline y comprobar CI (P0)

- [ ] Confirmar HEAD, ramas, commits recientes y cambios locales; comparar con el handoff.
- [ ] Inspeccionar acciones GitHub por la rama `dev`, logs completos de jobs bot/panel y los despliegues fallidos de Vercel (si se dispone de acceso autorizado).
- [ ] Confirmar versiones Node/npm, lockfiles, variables públicas de compilación y configuración root de Vercel. No actualizar dependencias a ciegas ni asumir que la falla es de código sin logs.
- [ ] Reproducir instalación, sintaxis, tests y build en entorno aislado. Registrar cada código de salida.
- [ ] Diferenciar fallos heredados de regresiones recientes; priorizar los que impidan ejecutar pruebas.

Comandos orientativos a contrastar con CI real (Bash, no ejecutar sin revisar scripts de terceros):

```bash
npm ci --legacy-peer-deps --allow-git=all --no-audit --no-fund
# El flag --allow-git depende de la versión npm; usar solo la política validada.
git ls-files -z -- '*.js' '*.mjs' '*.cjs' ':!frontend-next/**' | xargs -0 -r -n 1 node --check
node scripts/check-whatsapp-capabilities.mjs
npm test
cd frontend-next
npm install --legacy-peer-deps --no-audit --no-fund
npx tsc --noEmit
npm run build
```

No tratar `--no-audit` como una auditoría de seguridad; ejecutar auditorías por separado. Instalar ffmpeg donde corresponda. Preferir lockfile reproducible y corregir discrepancias con cambios explícitos. En PowerShell adaptar el chequeo de sintaxis o usar Git Bash. 

**Salida:** matriz de baseline, fallos y evidencia. No avanzar a release mientras CI o build fallen.

### Fase 1 — Revisar las reparaciones recientes (P0)

- [ ] Auditar `index.js`, `plugins/sockets-serbot.js`, `lib/connection-health.js`, `lib/subbot-lifecycle.js`, `services/lib/subbot-helpers.js`, `services/routes/subbots.js` y tests asociados.
- [ ] Validar la cola de arranque de 64 eventos, descarte en modo on-demand, orden real, eventos simultáneos y efecto de handlers asíncronos. Evitar que un evento obsoleto reponga QR/pairing.
- [ ] Verificar el lease de sesión desde panel, comandos, arranque, watchdog y hot reload. Rutas canónicas, symlinks, errores de inicialización, timeout antes de abrir socket, reconexión, autenticación y terminales 401/403/440/405.
- [ ] Revisar si se libera el lease antes de finalizar el cierre del socket o escrituras en curso. Probar fallos de `makeWASocket` durante reemplazos; evitar leases/cachés/temporizadores huérfanos.
- [ ] Revisar borrado explícito de subbots activos y limpieza de carpetas. Proteger directorios fuera de la raíz, path traversal, symlinks y carreras con reconexión. Evitar que el borrado recree credenciales o un registro.
- [ ] Evaluar si se necesita bloqueo entre procesos o prohibir despliegues que compartan directorio. El bloqueo heredado es exclusivamente dentro de un proceso.
- [ ] Revisar actualizaciones tardías del panel que puedan republicar QR/códigos después de conectar; verificar la expiración real de secretos.
- [ ] Pruebas de regresión con emitters falsos, reloj simulado, rutas temporales y escrituras retardadas.

**Salida:** ausencia demostrada de doble apertura en escenarios probados y estado consistente. No asumir que los fixes heredados son correctos por haber sido commiteados.

### Fase 2 — Cierre ordenado y ciclo de vida (P0)

- [ ] Sustituir las salidas inmediatas de SIGINT/SIGTERM por un shutdown idempotente y acotado; diseñar un coordinador testeable.
- [ ] Bloquear nuevas conexiones, comandos largos, tareas y peticiones de escritura durante el drenaje. Detener watchdog, watcher de plugins, polling, intervalos, cron y reconexiones.
- [ ] Cerrar sockets principal y subbots (incluyendo pendientes); no ejecutar `logout` ni revocar sesión al apagar normalmente.
- [ ] Drenar escrituras de credenciales y DB; cerrar pool PostgreSQL, HTTP/Socket.IO, caches y workers siguiendo orden de dependencias real.
- [ ] Añadir plazo máximo de shutdown configurable, salida no cero cuando corresponda, logs sanitizados, y prueba de doble señal, error de DB y trabajo colgado. No perder datos silenciosamente.
- [ ] Probar reinicio con sesión preservada y apagado de contenedor en entorno aislado.

**Salida:** reinicio reproducible, sin nuevas reconexiones durante cierre ni borrado de sesiones; timeout documentado.

### Fase 3 — Seguridad, datos y dependencias (P0)

- [ ] Inventario de rutas HTTP/Socket.IO: permisos owner/admin/usuario, ownership por subbot, expiración/revocación JWT, CORS, límites de body, rate limiting, estados de autenticación y caches de secretos. Probar casos 401/403/409/413 y errores.
- [ ] Revisar entradas URL/media/archivos: SSRF, rutas locales, symlinks, ZIP traversal, tamaño, tiempo máximo, contenido y aislamiento de ffmpeg.
- [ ] Revisar persistencia, carreras de escritura, rollback ante fallos, transacciones, consistencia de economía/gacha/premium, IDs duplicados y migraciones. Pruebas con PostgreSQL desechable y sin credenciales reales.
- [ ] Ejecutar auditorías npm raíz/panel, revisar transitivas y candidatos, licencias, origen de dependencias Git, integridad del lockfile y scripts de instalación. No aplicar `npm audit fix --force` a ciegas.
- [ ] Revisar tratamiento de errores, redacción de logs, almacenamiento y caducidad de QR/pairing y backups. Reportar vulnerabilidades sin secretos.

**Salida:** hallazgos clasificados por severidad y tratamiento; P0/P1 resueltos o bloqueados explícitamente con mitigación verificable. No publicar con riesgos críticos abiertos.

### Fase 4 — Auditoría de comandos y funcionalidades (P1)

- [ ] Generar inventario automático de todos los archivos `plugins/`, comandos, alias, categoría, permisos, dependencias, proveedor, pruebas y estado.
- [ ] Revisar carga, hot reload, comandos duplicados, expresiones regulares, prefijos, permisos de privado/grupo/admin, colas, cooldown, errores y latencia. Aislar side effects en importaciones.
- [ ] Verificar país/número/identidad: prefijos internacionales, JID/LID, nombres reales, formatos y privacidad. No inferir país con datos insuficientes; añadir pruebas de números internacionales y errores históricos.
- [ ] Revisar administración de grupos, bienvenida/despedida, anti-spam/antibot, perfil, economía, gacha/inventario/intercambios, premium, búsquedas/descargas, utilidades y stickers (incluidos packs y sonido si están expuestos). No incorporar nuevas funciones mientras las actuales estén rotas.
- [ ] Para proveedores externos, revisar APIs y dependencias actuales, timeouts, errores, fallback razonable, términos y límites; no inventar resultados ni usar credenciales reales en CI.
- [ ] Deshabilitar únicamente funcionalidades demostrablemente incompatibles o inseguras, con motivo, mensaje al usuario y plan de recuperación; no ocultar fallas.

**Salida:** catálogo de comandos con estado individual PASS / FAIL / BLOCKED / NO TEST; pruebas por categoría y casos de error.

### Fase 5 — Rendimiento y recursos (P1)

- [ ] Medir RSS/heap, event-loop lag, CPU, cantidad de timers, sockets, tamaño de caches y tiempo de comandos con carga reproducible y varios subbots sintéticos.
- [ ] Revisar `defaultQueryTimeoutMs: 0`, consultas lentas, operaciones síncronas FS, timers, cachés sin límites, listeners, hot reload y retención de objetos.
- [ ] Aplicar límites de concurrencia, timeouts, backpressure, caché/TTL y limpieza con métricas antes/después. Evitar nuevas dependencias pesadas sin una necesidad medida.
- [ ] Probar degradación cuando proveedores estén lentos, recuperación y sesiones independientes. Definir presupuestos realistas según VPS (no inventar RAM/CPU disponibles).

**Salida:** benchmark reproducible, perfil de carga, presupuesto documentado y ausencia de crecimiento anómalo en la ventana probada.

### Fase 6 — Transporte WhatsApp y evaluación Baileys (P1)

- [ ] Investigar upstream y forks mantenidos; verificar actividad, licencias, issues, seguridad, Node soportado, exportaciones ESM/CommonJS, build reproducible y compatibilidad del protocolo.
- [ ] Comparar el upstream oficial fijado en dev contra la versión estable candidata y las referencias históricas GataNina-Li/Yudzxml; repetir auditoría de transitivas, componentes nativos y scripts. Los forks son referencias, no dependencias aprobadas. Revisar `baileys-voip` según sección 9.
- [ ] Usar adaptador de transporte existente (`src/adapters/whatsapp/module-contract.js`) si se justifica; inventario real de exports utilizados en `lib/simple.js`, `lib/store.js`, `index.js` y plugins.
- [ ] Gate obligatorio: QR y pairing personalizado de ocho caracteres, sesiones independientes, QR expirado, reconexiones, JID/LID, grupos, mensajes, comandos, stickers, packs, botones interactivos, encuestas, multimedia y reproducción de stickers con sonido si aplica.
- [ ] Usar cuenta desechable autorizada y directorios aislados. No migrar credenciales existentes sin backup y plan de rollback. No asumir que un método presente en código funciona en clientes reales.
- [ ] Tomar decisión documentada: conservar, migrar gradualmente o posponer. No migrar si falta una capacidad obligatoria o existen riesgos no resueltos.

**Salida:** matriz de compatibilidad con evidencia, prueba reproducible y decisión técnica. La elección del upstream oficial se mantiene; actualizar su versión solo tras superar los gates.

### Fase 7 — Panel web, experiencia y diseño (P1)

- [ ] Reproducir fallo Vercel con logs reales. Revisar `vercel.json`, root directory, lockfile, variables públicas y compatibilidad Next/PWA/Node. No cambiar opciones por conjetura.
- [ ] Revisar HTTP, Socket.IO, reconexión, sincronización, permisos y estados de carga/error/vacío; el panel debe reflejar el estado real de conexión.
- [ ] Probar flujos de login, QR, pairing, subbots, configuración, plugins, estadísticas y administración con Playwright o herramientas existentes; usar backend de prueba.
- [ ] Evaluar referencias de bots y paneles reales antes de rediseñar. Conservar identidad OguriCap y evitar una interfaz excesivamente técnica. Mejorar jerarquía, tipografía, textos en español, iconografía, responsive y accesibilidad. Diseñar los mensajes de cada comando directamente en su plugin según sección 9; no crear otra librería UI ni imponer tarjetas uniformes. Mantener compatibilidad con los helpers existentes hasta migrar sus consumidores.
- [ ] Los mensajes de consola y WhatsApp deben mostrar el nombre de la cuenta conectada cuando esté disponible; logs técnicos separados de mensajes de usuario. No mostrar teléfonos/secretos innecesariamente.
- [ ] Revisar README, ayuda dinámica, comandos disponibles y documentación de instalación, troubleshooting y uso.

**Salida:** typecheck y build exitosos, pruebas E2E y UX revisada. Si Vercel está bloqueado por acceso, distinguir build local de validación de despliegue.

### Fase 8 — Validación integrada y candidato de release (P0 antes de publicar)

- [ ] Instalación limpia en entorno equivalente a producción, lockfiles verificados.
- [ ] Ejecutar sintaxis, unit tests, integración PostgreSQL, E2E panel, auditoría de dependencias y capacidades de WhatsApp.
- [ ] Prueba live autorizada (cuenta de prueba) con registro de casos y resultados; comprobar apagado, reconexión, múltiples subbots y rollback.
- [ ] Verificar CI bot y panel sobre el mismo SHA candidato; revisar los logs, no solamente el badge.
- [ ] Revisar diff completo contra `main`, eliminar archivos temporales propios, credenciales accidentales, logs y artefactos no necesarios sin tocar cambios del usuario.
- [ ] Preparar changelog, informe de seguridad, matriz de comandos, plan de despliegue y reversión, backups y requisitos de infraestructura.
- [ ] Proponer candidato de release únicamente si todos los gates críticos se cumplen. No hacer merge/tag/publicación/deploy sin aprobación del propietario.

**Salida:** informe de release con SHA exacto, comandos/resultados, pendientes y decisión GO / NO-GO. No declarar producción lista si falta prueba crítica.

## 6. Entorno de agentes y skills multiplataforma (obligatorio)

**El agente ejecutor debe instalar, verificar y utilizar las skills de esta sección.** No limitarse a recomendar comandos al propietario. Esta preparación es la Fase -1 y precede a la Fase 0. Superpowers es la metodología principal; los demás repositorios aportan especialización, no frameworks adicionales completos. Las skills guían el trabajo: no sustituyen las pruebas ni autorizan acciones fuera del plan.

### Fase -1 — Preparar el agente y comprobar portabilidad

- [ ] Detectar CLI activo, versión, sistema operativo, Node/npm, permisos, conexión y skills ya instaladas. Verificar los requisitos vigentes del instalador, sin cambiar la versión de Node del runtime del bot. Usar un Node independiente para el tooling si hace falta.
- [ ] Leer las instrucciones existentes (`AGENTS.md`, `GEMINI.md`, `CLAUDE.md` o equivalentes) y conservarlas. Crear o actualizar un bloque breve en `AGENTS.md` que remita a este plan y la bitácora; configurar el archivo de contexto propio del CLI para leerlos cuando sea necesario. No asumir que todos los CLI leen automáticamente `AGENTS.md`.
- [ ] Inspeccionar los repositorios oficiales de skills, sus licencias, `SKILL.md`, referencias, scripts y hooks antes de instalar. Fijar una revisión confiable y documentar SHA/tag y origen de cada skill. No ejecutar scripts auxiliares no revisados, elevar permisos, habilitar MCP desconocidos ni entregar credenciales a herramientas externas.
- [ ] Instalar las skills seleccionadas en el workspace, con el instalador abierto de Vercel (`skills.sh`) o la integración oficial del CLI. No instalar en la VPS ni añadir al `package.json` del bot. No instalar todo ECC ni duplicar Superpowers nativo y genérico.
- [ ] Comprobar el inventario de skills, rutas, nombres declarados en el frontmatter y carga efectiva. Si el CLI necesita recargar o reiniciar la sesión, hacerlo cuando sea posible y comprobar que las instrucciones se conservan. Si no tiene soporte nativo, leer explícitamente los `SKILL.md` y sus referencias locales; no simular que se ejecutó un hook o subagente.
- [ ] Crear `docs/agent-skills.md` con CLI probado, versiones, origen/revisión, nombres reales, rutas, instalación, limitaciones y matriz de skills por fase. Conservar el lockfile de skills si lo genera el instalador y es apropiado para el repo; no versionar secretos, cachés ni configuración personal.
- [ ] Si una instalación está bloqueada por red, permisos o incompatibilidad, registrar evidencia y continuar con las reglas equivalentes del plan. No bloquear todo el proyecto por una herramienta auxiliar.

### 6.1. Selección de 16 skills

| Origen | Skill | Aplicación obligatoria |
|---|---|---|
| Superpowers | `systematic-debugging` | Reproducción, causa raíz y reparación de errores |
| Superpowers | `verification-before-completion` | Evidencia nueva antes de declarar éxito |
| Superpowers | `test-driven-development` | Regresiones y cambios de comportamiento |
| Superpowers | `writing-plans` | Descomponer fases en tareas verificables |
| Superpowers | `executing-plans` | Ejecutar tareas y revisar resultados |
| Superpowers | `requesting-code-review` | Revisar diff, regresiones y seguridad |
| wshobson/agents | `nodejs-backend-patterns` | Arquitectura ESM, servicios, errores y concurrencia |
| wshobson/agents | `modern-javascript-patterns` | Calidad de JS, asincronía y mantenibilidad |
| wshobson/agents | `dependency-upgrade` | Evaluación y migración de Baileys y dependencias |
| wshobson/agents | `auth-implementation-patterns` | JWT, RBAC, sesiones y autorización |
| ECC | `security-review` | Superficie de ataque, secretos y dependencias |
| ECC | `search-first` | Investigación de referencias y soluciones existentes |
| Supabase | `supabase-postgres-best-practices` | SQL, índices, transacciones y rendimiento PostgreSQL |
| Vercel | `vercel-react-best-practices` | React y Next.js, rendimiento y mantenibilidad |
| Vercel | `web-design-guidelines` | UX, accesibilidad y revisión visual |
| wshobson/agents | `e2e-testing-patterns` | Flujos completos y pruebas de integración UI |

`react-best-practices` es el nombre de la carpeta upstream; comprobar el identificador declarado (`vercel-react-best-practices`) en la revisión seleccionada. Superpowers puede necesitar sus skills auxiliares para activación y revisión; instalar las dependencias de metodología pertinentes, sin duplicar el framework. Adaptar ejemplos a `node:test`, ESM, PostgreSQL y Next.js existentes: no introducir Jest, TypeScript en el bot o Supabase como servicio solo porque una skill lo ejemplifica.

### 6.2. Instalación universal desde el repositorio

Fuentes oficiales: [Agent Skills](https://agentskills.io/), [instalador y comandos](https://github.com/vercel-labs/skills/blob/main/docs/commands.md), [Superpowers](https://github.com/obra/superpowers), [Agents](https://github.com/wshobson/agents), [ECC](https://github.com/affaan-m/ECC), [Vercel Agent Skills](https://github.com/vercel-labs/agent-skills), [Supabase Agent Skills](https://github.com/supabase/agent-skills).

Primero listar y contrastar los nombres, después de revisar el instalador y su versión:

```bash
npx skills --help
npx skills add obra/superpowers --list
npx skills add wshobson/agents --list
npx skills add affaan-m/ECC --list
npx skills add vercel-labs/agent-skills --list
npx skills add supabase/agent-skills --list
```

Comandos orientativos de instalación selectiva (sustituir cada `owner/repo` por `owner/repo@TAG_O_SHA_VERIFICADO` antes de ejecutar; usar el nombre exacto que devuelve `--list`). Las comillas en `'*'` evitan expansión del shell y seleccionan todos los agentes soportados por el instalador, no todos los CLI existentes. Preferir `--agent gemini-cli` o los identificadores que confirme la ayuda si se instala únicamente para los agentes presentes. Mantener alcance de proyecto (sin `-g`). No omitir confirmaciones de confianza.

```bash
npx skills add obra/superpowers --skill using-superpowers --skill systematic-debugging --skill verification-before-completion --skill test-driven-development --skill writing-plans --skill executing-plans --skill requesting-code-review --agent '*'
npx skills add wshobson/agents --skill nodejs-backend-patterns --skill modern-javascript-patterns --skill dependency-upgrade --skill auth-implementation-patterns --skill e2e-testing-patterns --agent '*'
npx skills add affaan-m/ECC --skill security-review --skill search-first --agent '*'
npx skills add supabase/agent-skills --skill supabase-postgres-best-practices --agent '*'
npx skills add vercel-labs/agent-skills --skill vercel-react-best-practices --skill web-design-guidelines --agent '*'
npx skills list
```

Si el instalador detecta copias repetidas o nombres ambiguos, seleccionar la ruta oficial del `SKILL.md` revisado. Evitar enlaces rotos en Windows; elegir copia si no se admiten symlinks. Verificar que las referencias de cada skill también estén disponibles. No usar `--all` porque instalaría catálogos completos. No actualizar automáticamente en mitad de una fase: validar una revisión nueva y registrar el cambio.

**Gemini CLI:** alternativa para Superpowers exclusivamente, usar su extensión oficial si se requiere la integración nativa y se revisaron sus capacidades: `gemini extensions install https://github.com/obra/superpowers`. Consultar la documentación de la versión para fijar revisión y revisar permisos. No ejecutar también la instalación genérica de Superpowers para ese mismo agente. Instalar los otros cuatro orígenes de forma selectiva. Comprobar con `gemini skills list --all` si está disponible y, en sesión interactiva, con `/skills list` y `/skills reload` si la versión los admite. Consultar https://geminicli.com/docs/cli/skills/.

**Codex, Claude Code, OpenCode, Qwen Code, Copilot CLI y otros:** consultar la integración oficial de cada CLI en el README de Superpowers y la lista de agentes del instalador. Compartir las skills en `.agents/skills/` cuando se admita; permitir que el instalador cree enlaces/rutas específicos. No afirmar paridad de hooks, comandos, herramientas o subagentes entre CLI. Si se cambia de agente, comprobar otra vez la disponibilidad antes de retomar.

### 6.3. Uso obligatorio por fase

| Fase | Skills que se deben cargar antes de trabajar |
|---|---|
| -1 Preparación | using-superpowers, search-first, verification-before-completion |
| 0 Baseline/CI | systematic-debugging, search-first, verification-before-completion |
| 1 Reparaciones heredadas | systematic-debugging, test-driven-development, nodejs-backend-patterns, requesting-code-review |
| 2 Ciclo de vida y shutdown | nodejs-backend-patterns, modern-javascript-patterns, test-driven-development, systematic-debugging |
| 3 Seguridad y persistencia | security-review, auth-implementation-patterns, supabase-postgres-best-practices, dependency-upgrade |
| 4 Comandos y funcionalidades | search-first, systematic-debugging, modern-javascript-patterns, test-driven-development |
| 5 Rendimiento | nodejs-backend-patterns, supabase-postgres-best-practices, systematic-debugging |
| 6 Baileys | search-first, dependency-upgrade, security-review, test-driven-development |
| 7 Panel web | vercel-react-best-practices, web-design-guidelines, e2e-testing-patterns, auth-implementation-patterns |
| 8 Release | verification-before-completion, requesting-code-review, security-review, e2e-testing-patterns |

En todas las fases aplicar `writing-plans` al descomponer trabajo complejo, `executing-plans` durante la ejecución y `verification-before-completion` antes de declarar un resultado. Usar revisión independiente si existe un agente revisor disponible; de lo contrario revisar explícitamente el diff y declarar el límite. Registrar qué skills se leyeron/aplicaron, no solo cuáles se instalaron.

### 6.4. Resolución de conflictos y continuidad

Las instrucciones del propietario, la seguridad del entorno y este plan tienen prioridad frente a workflows genéricos. Si una skill exige aprobar un diseño, crear worktrees, cambiar rama, hacer merge, desplegar, iniciar subagentes o usar herramientas no autorizadas, adaptar ese paso al plan. No omitir controles reales de aprobación del CLI ni desactivar sandbox. En lugar de forzar pausas repetidas para cada corrección reversible, trabajar por lotes pequeños con criterios verificables. Solicitar intervención solamente para credenciales, acceso, decisiones de producto irreversibles o acciones fuera de autorización. Mantener un único registro de progreso versionado y no permitir que varios agentes editen simultáneamente la misma rama/worktree sin coordinación.

**Salida de Fase -1:** inventario de skills disponible, instrucciones persistentes, comprobación de lectura y registro de limitaciones. No declarar compatibilidad universal comprobada: verificar cada CLI realmente usado. La configuración es transferible mediante archivos y referencias; las integraciones nativas pueden variar.

## 7. Registro de progreso recomendado

Actualizar una tabla de tareas con fase, prioridad, archivo, estado, SHA, skills aplicadas, comando ejecutado, resultado y bloqueo. Por cada commit incluir: defecto reproducido, corrección, prueba y efectos laterales. Al retomar una sesión, leer primero el plan y la última entrada de la bitácora, luego confirmar HEAD real; no comenzar de cero.

## 8. Prompt inicial para el agente

> Lee `OGURICAP_MASTER_PLAN.md` completamente y las instrucciones del repositorio. Trabaja sobre OguriCap-Bot en `dev`. Recupera el estado real de Git, CI y código; el handoff es una referencia, no una garantía. Empieza por Fase -1 (sección 6): instala tú mismo las skills seleccionadas de Superpowers, Agents, ECC, Vercel y Supabase para los CLI que se usarán, verifica su origen y carga, y registra la instalación. Después ejecuta Fase 0 y Fase 1 y continúa el resto del plan. Carga y aplica las skills asignadas a cada fase; no basta con instalarlas. Si una skill no está disponible, usa sus instrucciones revisadas cuando sea posible o sigue el procedimiento equivalente del plan y documenta el bloqueo. Reproduce fallos antes de reparar; ejecuta pruebas, revisa diffs y guarda commits atómicos cuando sea seguro. Continúa por fases independientes si existe un bloqueo externo. No añadas funcionalidades por añadir; utiliza la hoja de ruta de expansión y referencias de la sección 9 después de los gates correspondientes. No cambies la versión de Baileys sin validar pairing personalizado y sesiones, no publiques ni despliegues producción, no borres datos. Actualiza la bitácora con pruebas reales, SHA y pendientes. Informa en español con precisión; no declares terminadas fases que no estén verificadas.


## 9. Hoja de ruta de producto y expansión (13/12/2026)

**Estado:** plan de trabajo, no certificación de implementación. El propietario aprobó conceptualmente la propuesta visual del 13/12/2026 (menú, música Download/Live, Gacha, carreras, perfil, grupos, stickers, subbots, eventos, panel y consola Aurora); la validación visual en dispositivos reales sigue pendiente. Se integra con las fases 0–8; no las sustituye. Después de estabilizar cada área, trabajar en incrementos con pruebas. Las prioridades de expansión son propuestas de secuenciación, no fechas de entrega.

### 9.1. Decisiones vigentes

- Mantener Baileys oficial, Node.js ESM, PostgreSQL y el panel Next.js existentes. No reescribir el núcleo ni añadir frameworks por conveniencia. Reutilizar código probado.
- Separar las dos experiencias musicales: **Oguri Download** (archivo) y **Oguri Live** (reproducción en llamada); **Oguri Music** es la búsqueda y gestión compartida, no un tercer motor.
- Mantener los alias y usos actuales de `.play` y `.play2`. Primer incremento: selector explícito `.music <búsqueda>` y `.play --menu <búsqueda>`, sin cambiar las descargas directas; Live se indica como no disponible hasta validar VoIP. Añadir elección de modalidad al flujo de búsqueda, alternativa textual y accesos directos; comprobar que scripts y usuarios antiguos no pierdan el comportamiento de descarga.
- Presentación directamente en cada plugin mediante captions, template literals, formato nativo de WhatsApp, lettering, ornamentos, emojis y meters contextualizados. No crear una nueva librería UI. Reutilizar helpers pequeños existentes donde corresponda (escape, barras, reacciones, transporte interactivo). No eliminar Celestial/`lib/oguri-ui.js` hasta inventariar y migrar sus consumidores; no confundir este trabajo con Aurora Logger.
- Mantener identidad de Oguri Cap (Uma Musume), no la de OBEY. Los ejemplos de terceros son referencias de composición y experiencia, no textos, marcas, datos, assets ni código a copiar sin permiso.
- Mantener coste operativo bajo; no añadir servicios de pago, Chromium ni un fork adicional por defecto. Evaluar licencias y derechos de uso antes de reutilizar código o contenido. Rechazar automatización invasiva, suplantación, spam y recuperación de contenido privado sin permiso.

### 9.2. Inventario focalizado

Archivos constatados en dev durante la revisión de repositorio; su presencia no demuestra ejecución correcta.

| Área | Evidencia | Estado |
|---|---|---|
| Música y descarga | plugins/downloads-play.js, lib/play-audio-cache.js | Implementado sin validar |
| Letras y reconocimiento | plugins/tools-lyrics.js, plugins/tools-whatmusic.js | Implementado sin validar; comprobar proveedores y límites |
| Menú dinámico | plugins/main-menu.js, lib/dynamic-menu.js | Implementado sin validar |
| Interactividad | lib/oguri-interactive.js, test/interactive-media.test.mjs | Implementado sin validar; contrastar API upstream |
| Eventos y encuestas | plugins/group-community-events.js, lib/community-events.js | Implementado sin validar |
| Stickers | lib/sound-sticker.js, lib/native-sticker-pack.js, lib/sticker-library.js, lib/community-sticker-catalog.js | Implementado sin validar |
| RPG/Gacha | lib/economy-engine.js, lib/gacha-claim-state.js, lib/gacha-inventory.js, plugins/rpg-dungeon.js | Implementado sin validar |
| Logging | src/core/logging/logger.js, src/core/logging/presentation.js | Implementado sin validar |
| VoIP, cola persistente, radio, playlists y estadísticas musicales | No identificados como sistemas completos en la inspección focalizada | Pendiente de inventario exhaustivo y desarrollo si faltan |

### 9.3. Investigación competitiva: fuentes y límites

| Referencia | Evidencia observada / aplicación | Decisión |
|---|---|---|
| [WhiskeySockets/Baileys VoIP](https://github.com/WhiskeySockets/Baileys/tree/master/packages/voip) | README, package.json y ejemplos de audio, grupo y video | Candidato principal; peer Baileys ^7.2.0 en paquete 0.1.1 inspeccionado |
| [Sypthon/wa-voice-music-bot](https://github.com/Sypthon/wa-voice-music-bot) | src/music/player.js, queue.js, resolver.js; cola, shuffle, retry, persistencia descrita; el autor declara WhatsApp live no probado | Estudiar lógica musical; no adoptar Chromium |
| [Yudzxml/Baileys](https://github.com/Yudzxml/Baileys) | examples/voip-call.js: cola, skip, salida automática y eventos | Referencia, no sustituir upstream |
| [LuxyTeam/baileys-caller-optimized](https://github.com/LuxyTeam/baileys-caller-optimized) | README, tests y benchmark de buffers y recursos; solo llamadas salientes 1:1 | Estudiar optimización, no adoptar métricas como propias |
| [HirooSy/baileys-lite](https://github.com/HirooSy/baileys-lite) | src/voip/call/WaCallManager.js: límite de llamadas y limpieza | Referencia de ciclo de vida |
| [BLACK PANTHER](https://github.com/koyoteh/BLACK-PANTHER) | panther/lib/audioIntegrity.js, playAudio.js, plugins/Groups/gstatus.js y poll.js | Estudiar integridad del audio y estados; código ofuscado, no importar |
| [ChisatoBOT](https://github.com/TobyG74/ChisatoBOT) | src/commands/games/tetris.ts y src/libs/werewolf: HTML y roles multijugador | Werewolf como referencia; HTML experimental |
| [Aethero](https://github.com/Syllkom/Aethero) | plugins/rpg/blockblast.plugin.js y shop.plugin.js: tablero Canvas y mercado | Evaluar renderizado ligero y economía |
| [Tederby/Whatsapp-Multi-Bots](https://github.com/Tederby/Whatsapp-Multi-Bots) | commands/yuegame.js: interfaz HTML Snake | Referencia experimental; preferir web propia si el cliente no soporta HTML |
| [wabot-aq](https://github.com/KodYazicam/wabot-aq) | src/i18n/index.js: idiomas por usuario/chat y fallback | Estudiar i18n sin nueva arquitectura innecesaria |
| [ShadowBot-MD](https://github.com/DIEGO-OFC/ShadowBot-MD), [ShadowBot](https://github.com/Shadow0fc/ShadowBot) | plugins/menu.js, rpg-daily.js, dl-play.js: marcos, lettering y multimedia | Referencias visuales por comando |
| [YuzukiBot](https://github.com/Hoshinari/YuzukiBot-MD), [YukiBot](https://github.com/iamDestroy/YukiBot-MD), [YurineBot](https://github.com/EnzikOFC/YurineBot-MD), [Tsubasa](https://github.com/ingkevin10/Tsubasa-Bot), [GataBot](https://github.com/GataNina-Li/GataBot-MD) | Menús, perfiles, Gacha, configuraciones, ornamentos | Comparar plugins y funcionalidades individualmente |
| [bunny-girl-bot-v2](https://github.com/adan292/bunny-girl-bot-v2) | plugins/grupos/evento.js: eventos y zonas horarias | Ampliar el comando existente, no duplicarlo |

Pendientes: identificar Yuli exacto, verificar licencias y revisiones SHA antes de reutilizar código, comprobar AzahraBot (acceso fallido), validar capacidades de forks y formato HTML en clientes reales. No convertir afirmaciones de README ni conteo de archivos en pruebas de funcionamiento. Documentar repositorio, ruta, SHA, licencia, hallazgo, relevancia y estado de validación en la auditoría competitiva.

### 9.4. Fase 9A — Experiencia visual y multimedia (P1 después de baseline)

- [ ] Inventariar por plugin los mensajes de uso, éxito, error, cooldown, progreso, permisos, resultados vacíos, menciones, captions y formatos nativos.
- [ ] Proponer muestras por categoría (menú, Gacha, perfil, RPG, grupos, descargas, subbots, avisos) y aprobarlas visualmente antes de una migración masiva. Usar la última propuesta aprobada conceptualmente el 13/12/2026 como referencia; no recuperar las maquetas anteriores rechazadas.
- [ ] Mantener mensajes humanos en español; usar lettering decorativo en encabezados, no en alias, códigos, números críticos ni todos los textos. Validar contraste, saltos de línea, graphemes, ancho móvil, lectura de pantalla y fallback sencillo.
- [ ] Conservar los comandos y sus permisos; migrar en lotes pequeños con snapshots o aserciones de mensajes y pruebas de integración. Mantener los errores internos en Aurora, referencias de error seguras para el usuario y nombre real de cuenta conectada.
- [ ] Contrastar adaptador interactivo con API oficial (`interactive.nativeFlow`, `quick_reply`, `single_select`, `cta_url`, `cta_copy`, carruseles). No confundir `cta_call` con VoIP. Validar autorización, identificadores de acciones, caducidad y alternativa por comando.
- [ ] Revalidar packs, stickers con sonido, miniaturas, PTV, audio, álbumes, reacciones y edición de mensajes. Usar progreso medido, no porcentajes ficticios.

**Aceptación:** Android/iOS/Web en cuentas de prueba, mensajes legibles y comandos existentes sin regresiones; muestras visuales aprobadas por propietario.

### 9.5. Fase 9B — Oguri Download + Oguri Live (P1 condicionado a transporte)

Flujo: búsqueda de canción o enlace autorizado → resultado con metadatos → elegir archivo de audio/video o escuchar en llamada → ejecutar el modo elegido. El botón de llamada debe requerir una solicitud explícita del usuario. Las opciones se presentan solo si el modo está habilitado y disponible; si no hay interactividad, ofrecer comandos equivalentes.

**Download:** reutilizar el pipeline actual de búsqueda, proveedores, caché, metadatos y progreso. Validar MIME, tamaño, integridad, duración esperada, timeout, cancelación, archivos temporales y fallback de proveedor. Ofrecer audio, video y nota de voz donde sean compatibles; no prometer formatos o calidad no obtenibles. Evitar duplicar descargas entre modos. Respetar licencias, autorizaciones y términos de origen.

**Live:** evaluar la versión estable oficial compatible; 7.2.1 fue una candidata documentada anteriormente, no un pin definitivo. Revisar versión publicada, changelog, paquete, lockfile y pruebas antes de elegir. El paquete `baileys-voip` 0.1.1 inspeccionado declara peer `baileys ^7.2.0`, Node >=20 y `node-datachannel >=0.33.6` opcional. Para Node, verificar el relay nativo y FFmpeg; video requiere libx264. La interfaz PCM observada es s16le mono 16 kHz/60 ms; no prometer estéreo ni calidad de la fuente.

- [ ] PoC aislada: una llamada privada con archivo propio/autorizado, estados ringing/active/ended, aceptación, timeout, cancelación y cleanup; conservar pairing QR y código personalizado de ocho caracteres.
- [ ] Reutilizar socket autenticado existente; crear gestor VoIP bajo demanda, aislar sesiones por cuenta/chat, cerrar al desconectar; no aceptar todas las llamadas entrantes por defecto.
- [ ] Probar llamada grupal mediante enlace autorizado, lista de participantes, salida, pérdida de red y reconexión. No llamar masivamente a miembros de grupos; no grabar ni transcribir terceros sin consentimiento específico.
- [ ] Motor musical: cola por sesión, play/pause/resume/skip/stop/leave, repeat, shuffle sin repetir dentro del ciclo, volumen, estado y progreso. Seek, filtros y autoplay condicionados a soporte real; separar stop de fin natural para evitar reproducción no deseada.
- [ ] Gestionar carreras de eventos (skip y track-end, cancelación durante resolución, desconexión, parada y reinicio), idempotencia, timeouts y fallback acotado. Un error de pista no derriba el proceso.
- [ ] Guardar colas y preferencias con la persistencia existente; no restablecer una llamada ni marcar números automáticamente tras reiniciar.
- [ ] Compartir catálogo, resolver y caché con Download; evaluar MelodíaAPI, NodeLink/Lavalink y Nyxlink solo como proveedores compatibles de metadatos/resolución o fuentes autorizadas. No reutilizar transporte de Discord como si fuera WhatsApp ni asumir que Spotify entrega audio completo.
- [ ] Medir RSS, heap, CPU, event-loop lag, jitter/paquetes, arranque de llamada, buffering, procesos FFmpeg y latencia de comandos. Comenzar con una llamada simultánea global configurable en la PoC; aumentar según mediciones. Límite de duración e inactividad; apagar motor en idle.
- [ ] Asegurar permisos, consentimiento, límites por usuario/grupo, acceso DJ y votación skip. Feature flag desactivado por defecto hasta gates live; rollback independiente.

Comandos propuestos, sujetos a inventario de alias: `.play <búsqueda>`, `.music play`, `.music join`, `.music queue`, `.music pause`, `.music resume`, `.music skip`, `.music stop`, `.music leave`, `.music loop`, `.music shuffle`, `.music volume`, `.music now`. Mantener alias existentes y ayuda actualizada.

**Aceptación:** archivo de descarga correcto; llamada autorizada con audio audible; cola sin cruces entre sesiones, permisos comprobados, sin procesos/listeners huérfanos al finalizar, métricas comparadas contra baseline y fallback de descarga operativo si VoIP falla. Video es una fase independiente, no bloqueo de descarga.

### 9.6. Fase 9C — Producto musical y social (P2)

- [ ] Playlists personales y colaborativas, favoritos, historial opt-in, radio, recomendaciones y autoplay acotado. Importar metadatos solo de fuentes autorizadas; permitir borrar historial.
- [ ] Listening Party con permisos DJ, votación skip y eventos nativos; compartir información de sesión sin exponer datos personales.
- [ ] Ampliar reconocimiento musical y letras existentes; audio studio (conversiones, efectos, transcripción opt-in con proveedor evaluado), trivias musicales y karaoke autorizado.
- [ ] Video en llamada con contenido propio/autorizado, sincronización A/V, límites de resolución y CPU; primero PoC separada.
- [ ] Estados musicales y grupales, álbumes, publicaciones en canales y administración de comunidades con roles y consentimiento; no automatizar difusión masiva.
- [ ] Controles de reproducción desde el panel existente, con autorización por sesión, estados en tiempo real y gestión de concurrencia. No exponer tokens ni enlaces privados.
- [ ] Estadísticas musicales y recompensas virtuales: registrar solo eventos verificables, evitar duplicados y abuso; controles de privacidad. No confundir reproducción del bot con tiempo de escucha individual sin evidencia.

**Aceptación:** funcionalidades opt-in, persistencia consistente, control de acceso y consumo dentro del presupuesto medido.

### 9.7. Fase 9D — Juegos, Gacha, comunidad y personalización (P2/P3)

- [ ] Comparar catálogo y aliases antes de añadir comandos: juegos de mesa, trivias, Werewolf/Mafia, ahorcado, matemáticas, tableros Canvas, misiones y torneos.
- [ ] Ampliar RPG/Gacha existente sin romper saldos ni colecciones: rareza, entrenamiento, carreras temáticas, duelos, objetos, mercado, clanes y temporadas. Usar moneda virtual sin conversión a dinero real ni apuestas reales; pruebas de transacciones e idempotencia.
- [ ] Priorizar tableros por imagen con comandos o interfaz web propia. HTML/rich response de forks, estados musicales especiales y formatos no soportados por upstream quedan experimentales; no falsificar procedencia de mensajes ni cambiar de fork para aparentar compatibilidad.
- [ ] Mejorar eventos y encuestas existentes, bienvenida/despedida con fondos configurables, niveles, permisos por subbot, filtros de grupos, packs y búsqueda de stickers. Respetar opt-out y no recuperar mensajes de visualización única sin permiso.
- [ ] Evaluar español/portugués/inglés, fallback por usuario/chat y ayuda. Mantener textos propios de cada plugin y recursos localizables sin multiplicar lógica.
- [ ] Panel y landing responsive con identidad Oguri; revisar los flujos actuales antes de rediseñarlos. Referencias, pantallas aprobadas y criterios de accesibilidad independientes del rediseño de WhatsApp.

**Aceptación:** pruebas de reglas, sesiones aisladas, concurrencia, autorización y recursos; ningún sistema experimental habilitado por defecto.

### 9.8. Ejecución y release

Orden: Fase -1 → baseline/seguridad/ciclo de vida → auditoría de comandos y transporte → lotes visuales y multimedia → PoC VoIP → Download/Live integrado → producto musical y ampliaciones sociales/juegos. Ejecutar Fase 8 antes de cualquier candidato de publicación; los sistemas experimentales no son prerrequisitos para una versión estable que no los habilite.

Aplicar las skills de fases 4–7 a 9A–9D, más `security-review`, `test-driven-development` y `verification-before-completion`. Para la parte web, `web-design-guidelines`, `vercel-react-best-practices` y `e2e-testing-patterns`. Revisar licencias, dependencias, costes y mediciones. Registrar cada tarea con evidencia, estado y SHA; separar pruebas offline, live y limitaciones.

La actualización de esta sección es documental. No autoriza instalar paquetes, desplegar, grabar llamadas, publicar releases o realizar merge a main sin los controles de las fases anteriores.

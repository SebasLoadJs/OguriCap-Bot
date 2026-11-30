# OguriCap Bot — Plan maestro de ingeniería y estabilización v2.1.0

> Handoff para Gemini CLI, Codex u otro agente con acceso al repositorio y terminal.
> Revisión 2 — incorpora preparación obligatoria de Agent Skills multiplataforma (Fase -1).
> Punto de transferencia: 29 de noviembre de 2026. Este documento es un plan ejecutable, no una certificación de estabilidad ni una autorización de despliegue.

## 1. Misión

Entregar un bot de WhatsApp multidispositivo estable, mantenible, seguro y agradable de utilizar, con subbots, panel de administración web y comandos funcionales. Priorizar reparar y verificar lo existente antes de añadir características. No reescribir el proyecto sin una justificación demostrable. El resultado se debe validar mediante pruebas reales y reproducibles, no por el número de commits.

## 2. Contexto y punto de partida

- Repositorio: https://github.com/SebasLoadJs/OguriCap-Bot
- Rama de trabajo: `dev`; versión declarada: `2.1.0`.
- Último commit confirmado durante el handoff: `358637d5db826a29cf4ff33051ddf8cdcee078d1`.
- Última comparación confirmada: `dev` 59 commits por delante de `main`, 0 por detrás. Base `main`: `d3cf014ae92519e874bc77cb5219de6f09c8de61`. Volver a comprobar; estos datos pueden cambiar.
- Stack: Node.js ESM, Baileys, Express/servicios HTTP y Socket.IO, PostgreSQL, Next.js/React/TypeScript, ffmpeg, Docker y GitHub Actions.
- Transporte actual: `GataNina-Li/Baileys`, commit `36273665da8fa8a0dd9e6e1fc5488ecd158525f3`. No cambiar sin evaluación y pruebas.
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
| Migración Baileys | Evaluación, no migrado | Exportaciones, seguridad, pruebas en cuenta de prueba |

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
- [ ] Comparar GataNina-Li actual contra Yudzxml y opciones justificadas en tabla de capacidades; repetir auditoría de transitivas, Jimp, componentes nativos y scripts revisados.
- [ ] Usar adaptador de transporte existente (`src/adapters/whatsapp/module-contract.js`) si se justifica; inventario real de exports utilizados en `lib/simple.js`, `lib/store.js`, `index.js` y plugins.
- [ ] Gate obligatorio: QR y pairing personalizado de ocho caracteres, sesiones independientes, QR expirado, reconexiones, JID/LID, grupos, mensajes, comandos, stickers, packs, botones interactivos, encuestas, multimedia y reproducción de stickers con sonido si aplica.
- [ ] Usar cuenta desechable autorizada y directorios aislados. No migrar credenciales existentes sin backup y plan de rollback. No asumir que un método presente en código funciona en clientes reales.
- [ ] Tomar decisión documentada: conservar, migrar gradualmente o posponer. No migrar si falta una capacidad obligatoria o existen riesgos no resueltos.

**Salida:** matriz de compatibilidad con evidencia, prueba reproducible y decisión técnica. Migración opcional, estabilidad obligatoria.

### Fase 7 — Panel web, experiencia y diseño (P1)

- [ ] Reproducir fallo Vercel con logs reales. Revisar `vercel.json`, root directory, lockfile, variables públicas y compatibilidad Next/PWA/Node. No cambiar opciones por conjetura.
- [ ] Revisar HTTP, Socket.IO, reconexión, sincronización, permisos y estados de carga/error/vacío; el panel debe reflejar el estado real de conexión.
- [ ] Probar flujos de login, QR, pairing, subbots, configuración, plugins, estadísticas y administración con Playwright o herramientas existentes; usar backend de prueba.
- [ ] Evaluar referencias de bots y paneles reales antes de rediseñar. Conservar identidad OguriCap y evitar una interfaz excesivamente técnica. Mejorar jerarquía, tipografía, textos en español, iconografía, responsive y accesibilidad.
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

> Lee `OGURICAP_MASTER_PLAN.md` completamente y las instrucciones del repositorio. Trabaja sobre OguriCap-Bot en `dev`. Recupera el estado real de Git, CI y código; el handoff es una referencia, no una garantía. Empieza por Fase -1 (sección 6): instala tú mismo las skills seleccionadas de Superpowers, Agents, ECC, Vercel y Supabase para los CLI que se usarán, verifica su origen y carga, y registra la instalación. Después ejecuta Fase 0 y Fase 1 y continúa el resto del plan. Carga y aplica las skills asignadas a cada fase; no basta con instalarlas. Si una skill no está disponible, usa sus instrucciones revisadas cuando sea posible o sigue el procedimiento equivalente del plan y documenta el bloqueo. Reproduce fallos antes de reparar; ejecuta pruebas, revisa diffs y guarda commits atómicos cuando sea seguro. Continúa por fases independientes si existe un bloqueo externo. No añadas funcionalidades por añadir, no migres Baileys sin validar pairing personalizado y sesiones, no publiques ni despliegues producción, no borres datos. Actualiza la bitácora con pruebas reales, SHA y pendientes. Informa en español con precisión; no declares terminadas fases que no estén verificadas.


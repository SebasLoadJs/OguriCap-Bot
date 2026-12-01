# Auditoría de Panel Web, Vercel y UX — Fase 7 (2026-12-01)

## 1. Configuración Vercel vs Build Local

- **Causa raíz reproducida:** [`vercel.json`](file:///home/OguriCap-Bot-dev/vercel.json) definía `"installCommand": "cd frontend-next && npm install --no-audit --no-fund"` sin `--legacy-peer-deps` ni uso determinista del lockfile (`package-lock.json` de `frontend-next`).
- **Corrección aplicada:** actualizado [`vercel.json`](file:///home/OguriCap-Bot-dev/vercel.json) a:
  `"installCommand": "cd frontend-next && npm ci --legacy-peer-deps --no-audit --no-fund"`
  con `"buildCommand": "cd frontend-next && npm run build"` y `"outputDirectory": "frontend-next/.next"`.
- **Distinción explícita:**
  - **Build local (`frontend-next`):** **PASS** (`npx tsc --noEmit` sin errores y `npm run build` exitoso sobre Next.js `14.2.35`).
  - **Despliegue remoto Vercel:** **BLOQUEADO por acceso** en este entorno (no hay credenciales/autenticación activa de Vercel CLI ni ejecución contra la plataforma remota).

## 2. Auditoría HTTP, Socket.IO, Autenticación y Estado Real

Hallazgos y correcciones aplicadas en código cliente:

1. **URL de Socket.IO en producción ([`SocketContext.tsx`](file:///home/OguriCap-Bot-dev/frontend-next/src/contexts/SocketContext.tsx)):**
   - *Antes:* en `NODE_ENV === 'production'`, ignoraba `NEXT_PUBLIC_API_URL` cuando `window` estaba definido y forzaba `window.location.origin.replace(':3000', ':3001')`. En despliegues separados (panel en Vercel y API/Socket.IO en VPS), intentaba abrir el socket contra el host de Vercel.
   - *Después:* prioriza `NEXT_PUBLIC_API_URL` cuando está definido y solo recurre al fallback por origen si `NEXT_PUBLIC_API_URL` está vacío. Conserva reconexión exponencial (`reconnectionAttempts: 10`), listeners `online`/`offline` y sincronización de `bot:status`, `bot:qr`, `bot:connected`, `bot:disconnected` y `subbot:*`.
2. **Auth cross-origin y manejo de 401 ([`AuthContext.tsx`](file:///home/OguriCap-Bot-dev/frontend-next/src/contexts/AuthContext.tsx), [`api.ts`](file:///home/OguriCap-Bot-dev/frontend-next/src/services/api.ts)):**
   - *Antes:* `logout`, `changePassword` y `resetPassword` usaban rutas relativas `/api/auth/*` sin prefijar `NEXT_PUBLIC_API_URL` ni `credentials: 'include'` en cambio/reseteo de contraseña; además, el interceptor de `401` intentaba `/api/auth/refresh` incluso ante un `401` propio de `/api/auth/login`.
   - *Después:* los endpoints de `AuthContext.tsx` respetan `NEXT_PUBLIC_API_URL` con `credentials: 'include'`, y el interceptor de `api.ts` omite `/api/auth/refresh` cuando la petición original es `/api/auth/login`.
3. **Estado global protegido ([`BotGlobalStateContext.tsx`](file:///home/OguriCap-Bot-dev/frontend-next/src/contexts/BotGlobalStateContext.tsx)):**
   - *Antes:* disparaba `refreshGlobalState()` al montar sin comprobar `isAuthenticated`.
   - *Después:* verifica `isAuthenticated` antes de consultar `/api/bot/global-state` y sincroniza `refreshGlobalState` al reconectar el socket.
4. **Limpieza de archivo muerto:** eliminado `frontend-next/src/contexts/BotStateContext.tsx` (archivo vacío de 0 bytes sin referencias).

## 3. Smoke Test de Rutas Compiladas y Browser

- **Servidor Next compilado (`127.0.0.1:3105`):** todas las rutas verificadas devolvieron `HTTP 200`, `<title>OguriCap-Bot</title>` y `NEXT_ERR=0`:
  - `/` (`200`)
  - `/login` (`200`)
  - `/dashboard` (`200`)
  - `/bot` (`200`)
  - `/subbots` (`200`)
  - `/plugins` (`200`)
  - `/configuracion` (`200`)
- **Inspección de HTML SSR generado:** `lang="es"`, copia principal en español y carga inicial consistente (`frontend-next/.next/server/app/index.html` y `login.html`).
- **Playwright MCP en navegador real:** **NO EJECUTABLE en este host** porque Chromium/Chrome no está instalado en `/opt/google/chrome/chrome` (`Chromium distribution 'chrome' is not found`). El flujo E2E interactivo completo contra backend+navegador queda dependiente de un entorno con navegador instalado.

## 4. Revisión UX, Accesibilidad y Documentación

- **Idioma y layout ([`layout.tsx`](file:///home/OguriCap-Bot-dev/frontend-next/src/app/layout.tsx), [`MainLayout.tsx`](file:///home/OguriCap-Bot-dev/frontend-next/src/components/layout/MainLayout.tsx)):** HTML con `lang="es"`, soporte de tema y viewport responsivo (`mobile`/`tablet`/`desktop`), `useReducedMotion` presente en login y catálogo de plugins, indicador en tiempo real `RealTimeBadge` en pie de panel y páginas de estado (`/bot`, `/subbots`, `/plugins`, `/configuracion`) coherentes en español.
- **Documentación ([`README.md`](file:///home/OguriCap-Bot-dev/README.md)):** incluye tabla de funciones, instalación automática (Linux, Termux y Docker), vinculación QR / pairing de 8 caracteres, administración con `npm run manager`, sección de problemas frecuentes y seguridad.

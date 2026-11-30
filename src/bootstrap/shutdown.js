const DEFAULT_TIMEOUT_MS = 15000
const MIN_TIMEOUT_MS = 1000
const MAX_TIMEOUT_MS = 120000

/**
 * Clamp shutdown timeout from environment/config to a safe bounded range.
 */
export function resolveShutdownTimeoutMs(value) {
  if (value == null || value === '') return DEFAULT_TIMEOUT_MS
  const parsed = Number.parseInt(String(value).trim(), 10)
  if (!Number.isFinite(parsed)) return DEFAULT_TIMEOUT_MS
  if (parsed < MIN_TIMEOUT_MS) return MIN_TIMEOUT_MS
  if (parsed > MAX_TIMEOUT_MS) return MAX_TIMEOUT_MS
  return parsed
}

/**
 * Creates an idempotent, bounded graceful shutdown coordinator.
 */
export function createShutdownCoordinator({
  timeoutMs = resolveShutdownTimeoutMs(process.env.SHUTDOWN_TIMEOUT_MS),
  steps = [],
  onLog = (level, message) => {
    const fn = level === 'error' ? console.error : console.log
    fn(message)
  },
  onExit = (code) => process.exit(code),
} = {}) {
  const effectiveTimeoutMs = Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0
    ? Number(timeoutMs)
    : DEFAULT_TIMEOUT_MS

  let shuttingDown = false
  let activePromise = null

  const runSteps = async (signal, errors) => {
    for (const step of Array.isArray(steps) ? steps : []) {
      if (!step || typeof step.run !== 'function') continue
      const stepName = String(step.name || 'step')
      try {
        await step.run(signal)
      } catch (error) {
        const errorType = error?.name || 'Error'
        const errorCode = error?.code ? ` (${String(error.code)})` : ''
        errors.push({ step: stepName, error: errorType })
        try {
          onLog('error', `[SHUTDOWN] Error en fase "${stepName}": ${errorType}${errorCode}`)
        } catch {}
      }
    }
  }

  return {
    isShuttingDown() {
      return shuttingDown
    },
    shutdown(signal = 'SIGTERM') {
      if (activePromise) return activePromise
      shuttingDown = true
      const errors = []
      let timedOut = false
      let timer = null

      activePromise = (async () => {
        try {
          onLog('info', `[SHUTDOWN] Señal ${String(signal || 'SIGTERM')} recibida; iniciando cierre ordenado...`)
        } catch {}

        const workPromise = runSteps(signal, errors).then(() => 'completed')
        const timeoutPromise = new Promise((resolve) => {
          timer = setTimeout(() => {
            timedOut = true
            resolve('timeout')
          }, effectiveTimeoutMs)
          timer.unref?.()
        })

        await Promise.race([workPromise, timeoutPromise])
        if (timer) {
          clearTimeout(timer)
          timer = null
        }

        if (timedOut) {
          try {
            onLog('error', `[SHUTDOWN] Tiempo máximo agotado (${effectiveTimeoutMs}ms); finalizando proceso.`)
          } catch {}
        } else {
          try {
            onLog('info', errors.length ? `[SHUTDOWN] Cierre finalizado con ${errors.length} error(es).` : '[SHUTDOWN] Cierre ordenado completado.')
          } catch {}
        }

        const exitCode = timedOut || errors.length > 0 ? 1 : 0
        try {
          onExit(exitCode)
        } catch {}

        return { signal, timedOut, errors, exitCode }
      })()

      return activePromise
    },
  }
}

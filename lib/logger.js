export { oguriLogger as logger, logEvent, createOguriLogger, sanitizeEvent, connectedAccount } from '../src/core/logging/logger.js'
// Legacy import kept during migration. Console remains available for QR and operator prompts.
export function patchConsole() {}

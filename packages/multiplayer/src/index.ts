import { createLogger } from '@sistemazero/core/logging'
import { createApplication } from './composition-root'
import { loadEnv } from './infrastructure/config/env'

const logger = createLogger()
const env = loadEnv()
/**
 * MP-54: os alertas de capacidade e orçamento (e a recusa por capacidade) saem em nível de aviso,
 * para quem opera filtrar nos logs do provedor; o resto é informação.
 */
const WARN_EVENTS = new Set(['capacity.alert', 'capacity.refused'])
const app = createApplication(env, {
  log: (event, details) =>
    WARN_EVENTS.has(event) ? logger.warn(event, details) : logger.info(event, details),
})

let stopping = false
async function shutdown(signal: string, exitCode = 0) {
  if (stopping) return
  stopping = true
  logger.info('app.shutdown', { signal })
  // A drenagem (6.6) cabe no prazo: sem durabilidade, as salas seguem até `MP_DRAIN_GRACE_MS`; com
  // ela, saem para outro nó pelo diário. O Railway espera `drainingSeconds` antes do SIGKILL.
  const watchdog = setTimeout(() => process.exit(1), env.MP_DRAIN_GRACE_MS + 15_000)
  watchdog.unref()
  try {
    // Erro fatal não drena (o processo pode estar quebrado): a varredura dos outros nós retoma.
    if (exitCode === 0) {
      const report = await app.drain()
      logger.info('app.drained', {
        transferred: report.transferred.length,
        released: report.released.length,
        closed: report.closed.length,
        finished: report.finished.length,
      })
    }
    await app.stop()
    process.exit(exitCode)
  } catch {
    process.exit(1)
  }
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))
process.on('unhandledRejection', () => void shutdown('unhandledRejection', 1))
process.on('uncaughtException', () => void shutdown('uncaughtException', 1))

await app.start()

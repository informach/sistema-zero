import { createLogger } from '@sistemazero/core/logging'
import { createApplication } from './composition-root'
import { loadEnv } from './infrastructure/config/env'

const logger = createLogger()
const env = loadEnv()
const app = createApplication(env, { log: (event, details) => logger.info(event, details) })

let stopping = false
async function shutdown(signal: string, exitCode = 0) {
  if (stopping) return
  stopping = true
  logger.info('app.shutdown', { signal })
  const watchdog = setTimeout(() => process.exit(1), 15_000)
  watchdog.unref()
  try {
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

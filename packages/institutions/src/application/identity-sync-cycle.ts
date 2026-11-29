import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'

export interface IdentitySyncCycleHandle {
  stop(): Promise<void>
}
/** Uma volta por réplica; quem chama fornece o lock de sessão entre réplicas. */
export function startIdentitySyncCycle(opts: {
  run: () => Promise<unknown>
  intervalMs: number
  logger: Logger
  firstDelayMs?: number
}): IdentitySyncCycleHandle {
  if (opts.intervalMs <= 0) return { stop: async () => {} }
  let inFlight: Promise<void> | null = null
  let stopped = false
  const tick = () => {
    if (stopped || inFlight) return
    inFlight = opts
      .run()
      .then(() => undefined)
      .catch((error) => {
        opts.logger.error('institutions.identity.cycle_failed', { error: serializeError(error) })
      })
      .finally(() => {
        inFlight = null
      })
  }
  const first = setTimeout(tick, opts.firstDelayMs ?? 1000)
  const every = setInterval(tick, opts.intervalMs)
  first.unref?.()
  every.unref?.()
  return {
    async stop() {
      stopped = true
      clearTimeout(first)
      clearInterval(every)
      await inFlight
    },
  }
}

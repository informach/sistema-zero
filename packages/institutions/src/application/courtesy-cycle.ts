import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'

/** A primeira volta do ciclo, depois do boot (não segura a subida do serviço). */
export const COURTESY_CYCLE_FIRST_DELAY_MS = 30_000

/** O ciclo ligado: `stop()` limpa os temporizadores e espera a volta em andamento. */
export interface CourtesyCycleHandle {
  stop(): Promise<void>
}

/**
 * O ciclo diário do plano de cortesia (lote 16, seção 6.7 do contrato): a primeira volta 30 s depois
 * do boot e depois a cada `intervalMs` (15 min por padrão; `0` desliga). Cada volta é
 * `InstitutionCourtesyService.runCycle`, sob o lock de SESSÃO entre réplicas: a contagem do dia
 * (uma vez por dia), as indicações vencidas, os aceites e as liberações pendentes, a renovação, o
 * aviso e o fim. Uma volta por vez nesta réplica (o boot e o temporizador podem coincidir); os
 * temporizadores são `unref()` (não seguram o processo) e o `stop()` espera a volta em voo antes de
 * a conexão fechar. Quem liga decide não subir com `NODE_ENV=test`.
 */
export function startCourtesyCycle(opts: {
  run: () => Promise<unknown>
  intervalMs: number
  logger: Logger
  firstDelayMs?: number
}): CourtesyCycleHandle {
  if (opts.intervalMs <= 0) {
    opts.logger.info('institutions.courtesy.cycle_disabled', {})
    return { stop: async () => {} }
  }
  let inFlight: Promise<void> | null = null
  let stopped = false
  const tick = () => {
    if (stopped || inFlight) return
    inFlight = opts
      .run()
      .then(() => undefined)
      .catch((error) =>
        opts.logger.error('institutions.courtesy.cycle_failed', { error: serializeError(error) }),
      )
      .finally(() => {
        inFlight = null
      })
  }
  const first = setTimeout(tick, opts.firstDelayMs ?? COURTESY_CYCLE_FIRST_DELAY_MS)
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

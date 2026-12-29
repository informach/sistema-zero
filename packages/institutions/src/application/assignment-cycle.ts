import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'

/** A primeira volta do ciclo, depois do boot (não segura a subida do serviço). */
export const ASSIGNMENT_CYCLE_FIRST_DELAY_MS = 30_000

/** O ciclo ligado: `stop()` limpa os temporizadores e espera a volta em andamento. */
export interface AssignmentCycleHandle {
  stop(): Promise<void>
}

/**
 * O ciclo da tarefa e do plano (lote 18, seção 5.3 do contrato), no molde do
 * `mural-sync-cycle.ts`: a primeira volta 30 s depois do boot e depois a cada `intervalMs` (5 min
 * por padrão, `ASSIGNMENT_CYCLE_INTERVAL_MS`; `0` desliga). Cada volta é
 * `InstitutionAssignmentService.runCycle`, sob o lock de SESSÃO entre réplicas: grava o resultado
 * dos prazos vencidos e das encerradas, e relê o atraso. Uma volta por vez nesta réplica (o boot e
 * o temporizador podem coincidir); os temporizadores são `unref()` (não seguram o processo) e o
 * `stop()` espera a volta em voo antes de a conexão fechar. Quem liga decide não subir com
 * `NODE_ENV=test`.
 */
export function startAssignmentCycle(opts: {
  run: () => Promise<unknown>
  intervalMs: number
  logger: Logger
  firstDelayMs?: number
}): AssignmentCycleHandle {
  if (opts.intervalMs <= 0) {
    opts.logger.info('institutions.assignment.cycle_disabled', {})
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
        opts.logger.error('institutions.assignment.cycle_failed', { error: serializeError(error) }),
      )
      .finally(() => {
        inFlight = null
      })
  }
  const first = setTimeout(tick, opts.firstDelayMs ?? ASSIGNMENT_CYCLE_FIRST_DELAY_MS)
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

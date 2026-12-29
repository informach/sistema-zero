import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'

/** A primeira volta do ciclo, depois do boot (não segura a subida do serviço). */
export const MURAL_SYNC_FIRST_DELAY_MS = 30_000

/** O ciclo ligado: `stop()` limpa os temporizadores e espera a volta em andamento. */
export interface MuralSyncCycleHandle {
  stop(): Promise<void>
}

/**
 * O ciclo da sincronização do mural (lote 17, seção 2.4 do contrato), no molde do antigo
 * `courtesy-cycle.ts` (saiu no E1): a primeira volta 30 s depois do boot e depois a cada `intervalMs` (5 min
 * por padrão, `MURAL_SYNC_INTERVAL_MS`; `0` desliga). Cada volta é
 * `InstitutionMuralService.runCycle`, sob o lock de SESSÃO entre réplicas: empurra ao hub toda
 * instituição fora de `preparando` com o pedido de sincronização pendente (o empurrão depois de
 * cada mudança é melhor esforço; o ciclo garante que ele chega, também depois de o hub ficar fora).
 * Uma volta por vez nesta réplica (o boot e o temporizador podem coincidir); os temporizadores são
 * `unref()` (não seguram o processo) e o `stop()` espera a volta em voo antes de a conexão fechar.
 * Quem liga decide não subir com `NODE_ENV=test`.
 */
export function startMuralSyncCycle(opts: {
  run: () => Promise<unknown>
  intervalMs: number
  logger: Logger
  firstDelayMs?: number
}): MuralSyncCycleHandle {
  if (opts.intervalMs <= 0) {
    opts.logger.info('institutions.mural.cycle_disabled', {})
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
        opts.logger.error('institutions.mural.cycle_failed', { error: serializeError(error) }),
      )
      .finally(() => {
        inFlight = null
      })
  }
  const first = setTimeout(tick, opts.firstDelayMs ?? MURAL_SYNC_FIRST_DELAY_MS)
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

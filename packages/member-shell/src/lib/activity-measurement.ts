/**
 * Medição agregada do Jogo de Treino no player: junta rodadas e tempo por etapa e manda em lotes
 * (`api.measure`). Erro de rede some calado: a medição nunca atrapalha a criança nem tenta de
 * novo sem parar. O servidor soma sem o perfil (CLAUDE.md do members).
 */
import {
  ACTIVITY_MEASUREMENT_ITEMS_MAX,
  ACTIVITY_MEASUREMENT_SECONDS_MAX,
  type ActivityMeasurement,
} from '@sistemazero/core/activity-attempts'

export type MeasurementSend = (
  items: readonly ActivityMeasurement[],
  options: Readonly<{ keepalive?: boolean }>,
) => Promise<unknown>

/** Fila de itens: lote cheio sai na hora; `flush` manda o resto em lotes de até 60. */
export function createMeasurementQueue(send: MeasurementSend) {
  let queue: ActivityMeasurement[] = []
  const flush = (keepalive = false) => {
    while (queue.length > 0) {
      const chunk = queue.slice(0, ACTIVITY_MEASUREMENT_ITEMS_MAX)
      queue = queue.slice(ACTIVITY_MEASUREMENT_ITEMS_MAX)
      void send(chunk, keepalive ? { keepalive: true } : {}).catch(() => undefined)
    }
  }
  return {
    push(item: ActivityMeasurement) {
      queue.push(item)
      if (queue.length >= ACTIVITY_MEASUREMENT_ITEMS_MAX) flush()
    },
    flush,
    get size() {
      return queue.length
    },
  }
}

/**
 * Tempo à vista numa etapa. `stop` devolve a fatia (segundos inteiros, de 1 até 30 minutos; o
 * resto é cortado: aba esquecida aberta não vira hora de estudo) ou `null`.
 */
export function createStepTimer(now: () => number) {
  let running: { stepId: string; since: number } | null = null
  return {
    start(stepId: string) {
      running = { stepId, since: now() }
    },
    stop(): ActivityMeasurement | null {
      const slice = running
      running = null
      if (!slice) return null
      const seconds = Math.min(
        ACTIVITY_MEASUREMENT_SECONDS_MAX,
        Math.floor((now() - slice.since) / 1000),
      )
      return seconds >= 1 ? { kind: 'time', stepId: slice.stepId, seconds } : null
    },
    get stepId() {
      return running?.stepId ?? null
    },
  }
}

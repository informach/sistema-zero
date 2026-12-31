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
  let rounds = false
  const flush = (keepalive = false) => {
    rounds = false
    while (queue.length > 0) {
      const chunk = queue.slice(0, ACTIVITY_MEASUREMENT_ITEMS_MAX)
      queue = queue.slice(ACTIVITY_MEASUREMENT_ITEMS_MAX)
      void send(chunk, keepalive ? { keepalive: true } : {}).catch(() => undefined)
    }
  }
  return {
    push(item: ActivityMeasurement) {
      if (item.kind === 'round') rounds = true
      queue.push(item)
      if (queue.length >= ACTIVITY_MEASUREMENT_ITEMS_MAX) flush()
    },
    // Uma leitura da tentativa com auditoria por POST. Juntar até três
    // amostras de tempo, mas nunca adiar a comunicação de uma rodada.
    sample(item: ActivityMeasurement | null) {
      if (item) this.push(item)
      if (rounds || queue.length >= 3) flush()
    },
    flush,
    get size() {
      return queue.length
    },
  }
}

/**
 * Tempo visível numa etapa, pelo relógio monotônico do chamador. Cada fatia tem de 1 a 1800
 * segundos; várias fatias podem somar mais tempo. Não mede atenção nem comprova estudo.
 */
export function createStepTimer(now: () => number) {
  let running: { stepId: string; afterCompletion: boolean; since: number } | null = null
  const take = (stop: boolean): ActivityMeasurement | null => {
    const slice = running
    if (!slice) return null
    const at = now()
    if (!Number.isFinite(at) || at < slice.since) {
      running = null
      return null
    }
    const elapsed = at - slice.since
    const seconds = Math.min(ACTIVITY_MEASUREMENT_SECONDS_MAX, Math.floor(elapsed / 1000))
    if (stop) running = null
    else if (seconds > 0) running = { ...slice, since: at - (elapsed % 1000) }
    return seconds >= 1
      ? { kind: 'time', stepId: slice.stepId, afterCompletion: slice.afterCompletion, seconds }
      : null
  }
  return {
    start(stepId: string, afterCompletion: boolean) {
      running = { stepId, afterCompletion, since: now() }
    },
    /** A bounded visible slice, preserving fractional seconds for the next sample. */
    sample: () => take(false),
    stop(): ActivityMeasurement | null {
      return take(true)
    },
    get stepId() {
      return running?.stepId ?? null
    },
  }
}

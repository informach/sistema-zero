import { WORKSHOP_DELIVERY_MODES, type WorkshopDeliveryMode } from '../learning-context'
import type { LiveCohort } from './contracts'

/**
 * Modalidade da turma ao vivo (proposta Família, Etapa 4; decisões preservadas 1 e 7). A régua é
 * a mesma da oficina (`WorkshopDeliveryMode` de `core/learning-context`): a turma online usa a
 * transmissão; a presencial não abre transmissão, câmera, microfone nem gravação e não depende da
 * verificação operacional da mídia.
 */
export type LiveDeliveryMode = WorkshopDeliveryMode
export const LIVE_DELIVERY_MODES: readonly LiveDeliveryMode[] = WORKSHOP_DELIVERY_MODES

/**
 * Teto de participantes por modalidade, até a prova de carga (decisão 7: 8 online e 20
 * presencial são as referências das ofertas oficiais; a sala de 40 é do Escola, com outro
 * formato). A capacidade de cada turma é escolhida pela equipe dentro do teto.
 */
export const LIVE_CAPACITY_LIMITS: Readonly<Record<LiveDeliveryMode, number>> = Object.freeze({
  online_live: 8,
  onsite: 20,
})

export const LIVE_DELIVERY_MODE_LABELS: Readonly<Record<LiveDeliveryMode, string>> = Object.freeze({
  online_live: 'Online ao vivo',
  onsite: 'Presencial',
})

export function isLiveDeliveryMode(value: unknown): value is LiveDeliveryMode {
  return typeof value === 'string' && (LIVE_DELIVERY_MODES as readonly string[]).includes(value)
}

/** Turma gravada antes da modalidade existir é online (era a única forma). */
export function liveDeliveryModeOf(cohort: Pick<LiveCohort, 'deliveryMode'>): LiveDeliveryMode {
  return cohort.deliveryMode ?? 'online_live'
}

/** Só a turma online tem transmissão (mídia, gravação, verificação operacional). */
export function liveDeliveryUsesMedia(mode: LiveDeliveryMode): boolean {
  return mode === 'online_live'
}

/** O motivo da recusa, ou `null` quando a capacidade cabe na modalidade. */
export function liveCapacityIssue(mode: LiveDeliveryMode, capacity: unknown): string | null {
  const max = LIVE_CAPACITY_LIMITS[mode]
  if (
    typeof capacity === 'number' &&
    Number.isInteger(capacity) &&
    capacity >= 1 &&
    capacity <= max
  )
    return null
  return mode === 'onsite'
    ? `Uma turma presencial tem de 1 a ${max} participantes.`
    : `Uma turma online tem de 1 a ${max} participantes.`
}

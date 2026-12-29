import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/**
 * Formação e confirmação da turma oficial vendida às famílias (proposta técnica 08, seção 11).
 *
 * A turma com um mínimo de pagos nasce `forming`. Até o prazo de decisão (72 horas antes do
 * primeiro encontro), ela confirma quando junta o mínimo de crianças pagas, sem contar reservas,
 * repetidas, gratuitas nem outra turma. No prazo, sem o mínimo, ela é cancelada e cada pagamento
 * volta inteiro (a devolução é do funil). A turma comprada inteira (exclusiva) confirma pelo
 * pagamento do grupo, sem mínimo de compradores. Depois do prazo, só a turma confirmada vende.
 *
 * Turma sem mínimo (a de antes desta regra, ou a que a equipe vende sem formação) não passa por
 * aqui: fica confirmada desde o início e vende até o primeiro encontro, como antes.
 */

export const LIVE_FORMATION_DECISION_HOURS = 72
/**
 * Folga depois do prazo antes de cancelar: um pagamento feito antes do prazo ainda pode estar
 * chegando ao Members. A venda fecha no prazo e a reserva da turma formando vence nele.
 */
export const LIVE_FORMATION_SETTLE_MS = 10 * 60_000
export const LIVE_FORMATION_MINIMUM_MAX = 40

export type LiveFormationState = 'forming' | 'confirmed' | 'canceled'

/** O que fica guardado na turma. `decidedAt` só existe depois da decisão. */
export interface LiveCohortFormation {
  state: LiveFormationState
  decidedAt?: string | null
  /** Quantas crianças pagas havia na decisão. */
  paidSeats?: number | null
}

/** O que a família vê junto da data e do preço. */
export interface LiveFormationView {
  state: LiveFormationState
  minimumPaidSeats: number
  /** O prazo de decisão: 72 horas antes do primeiro encontro. */
  decisionAt: string
  paidSeats: number
}

export function liveFormationMinimumIssue(value: unknown): string | null {
  if (value === undefined || value === null) return null
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= LIVE_FORMATION_MINIMUM_MAX
    ? null
    : `O mínimo de crianças pagas vai de 1 a ${LIVE_FORMATION_MINIMUM_MAX}.`
}

/** O prazo de decisão a partir do começo do primeiro encontro. */
export function liveFormationDecisionAt(firstStartsAt: string): string {
  return new Date(
    Date.parse(firstStartsAt) - LIVE_FORMATION_DECISION_HOURS * 3_600_000,
  ).toISOString()
}

/** O estado guardado, ou o inicial: `forming` com mínimo, `confirmed` sem. */
export function liveFormationState(input: {
  minimumPaidSeats: number | null | undefined
  formation: LiveCohortFormation | null | undefined
}): LiveFormationState {
  if (input.formation) return input.formation.state
  return input.minimumPaidSeats ? 'forming' : 'confirmed'
}

/**
 * A decisão agora. `wait` = ainda formando antes do prazo; `confirm` = juntou o mínimo (ou o grupo
 * pagou); `cancel` = chegou o prazo sem o mínimo. Turma já decidida devolve `none`.
 */
export function liveFormationDecision(input: {
  state: LiveFormationState
  minimumPaidSeats: number | null | undefined
  paidSeats: number
  groupPaid: boolean
  decisionAt: string
  now: number
}): 'none' | 'wait' | 'confirm' | 'cancel' {
  if (input.state !== 'forming') return 'none'
  if (input.groupPaid || !input.minimumPaidSeats || input.paidSeats >= input.minimumPaidSeats)
    return 'confirm'
  return input.now >= Date.parse(input.decisionAt) + LIVE_FORMATION_SETTLE_MS ? 'cancel' : 'wait'
}

/**
 * A turma ainda vende? Cancelada, nunca; formando, só antes do prazo de decisão; confirmada, como
 * sempre (até o primeiro encontro, regra de quem chama).
 */
export function liveFormationSellable(input: {
  state: LiveFormationState
  decisionAt: string | null
  now: number
}): boolean {
  if (input.state === 'canceled') return false
  if (input.state === 'confirmed') return true
  return input.decisionAt !== null && input.now < Date.parse(input.decisionAt)
}

/**
 * Uma compra paga de turma cancelada pela formação, para o funil devolver inteira (técnica 08,
 * seção 11). Vaga avulsa ou turma exclusiva: o pedido e o componente identificam o que devolver.
 */
export const LiveCanceledPurchaseSchema = z
  .strictObject({
    cohortId: IdentityUuidSchema,
    orderId: IdentityUuidSchema,
    componentId: IdentityUuidSchema,
    canceledAt: z.iso.datetime(),
  })
  .readonly()
export type LiveCanceledPurchase = z.infer<typeof LiveCanceledPurchaseSchema>
export const LiveCanceledPurchasesSchema = z
  .strictObject({ purchases: z.array(LiveCanceledPurchaseSchema).max(500).readonly() })
  .readonly()
export type LiveCanceledPurchases = z.infer<typeof LiveCanceledPurchasesSchema>
/** Quanto tempo depois do cancelamento a lista ainda traz a compra (o funil grava e não repete). */
export const LIVE_CANCELED_PURCHASES_DAYS = 60

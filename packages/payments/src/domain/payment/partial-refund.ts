import {
  type FamilyRefundAttribution,
  FamilyRefundAttributionSchema,
} from '@sistemazero/core/commerce/family-refund-attribution'
import { DomainError, ValidationError } from '../shared/errors'

/**
 * Devolução parcial de um pagamento (proposta Família, "Perfis extras e devolução por
 * componente"): a saída antecipada do plano de 12 meses, ou de uma criança extra anual, devolve a
 * parte não usada de CADA componente, e um pagamento do pedido pode levar vários componentes. Cada
 * devolução tem a chave do pedido de quem pede (o funil: uma por componente), o valor exato e a
 * prova do provedor. Mora no próprio pagamento (`metadata.partialRefunds`), com o mesmo CAS do
 * estorno integral: uma de cada vez, a soma nunca passa do pago e o estorno integral não convive
 * com elas.
 *
 * Só Pix: a Efí aceita várias devoluções de um mesmo Pix, cada uma com o próprio id e valor, e a
 * consulta da devolução pelo id confirma o valor. No cartão, a consulta disponível só mostra o
 * estado da cobrança inteira; sem prova do valor devolvido, a devolução parcial é recusada.
 */
export const PARTIAL_REFUND_LIMIT = 20

export type PartialRefundState = 'EXECUTING' | 'UNKNOWN' | 'PENDING' | 'SUCCEEDED' | 'REJECTED'

export interface PartialRefund {
  version?: 2
  attribution?: FamilyRefundAttribution
  id: string
  /** Chave de quem pediu (idempotência): o mesmo pedido nunca devolve duas vezes. */
  key: string
  consumerId: string
  paymentId: string
  txid: string
  amountInCents: string
  /** Por que devolveu (memória de cálculo resumida, para a conciliação). */
  reason: string
  state: PartialRefundState
  requestedAt: string
  executionId: string
  startedAt: string
  observedAt: string | null
  completedAt: string | null
  providerRefundId: string
  providerStatus: string | null
}

export class PartialRefundNotSupportedError extends DomainError {
  readonly code = 'PARTIAL_REFUND_NOT_SUPPORTED'
}
export class PartialRefundConflictError extends DomainError {
  readonly code = 'PARTIAL_REFUND_CONFLICT'
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const STATES = ['EXECUTING', 'UNKNOWN', 'PENDING', 'SUCCEEDED', 'REJECTED'] as const

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function text(value: unknown, max = 200): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max
}
function instant(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  )
}
function nullableInstant(value: unknown): value is string | null {
  return value === null || instant(value)
}

export function partialRefundTerminal(refund: Pick<PartialRefund, 'state'>): boolean {
  return refund.state === 'SUCCEEDED' || refund.state === 'REJECTED'
}

function readOne(value: unknown): PartialRefund {
  if (
    !record(value) ||
    (Object.keys(value).length !== 15 && Object.keys(value).length !== 17) ||
    typeof value.id !== 'string' ||
    !uuid.test(value.id) ||
    !text(value.key) ||
    !text(value.consumerId) ||
    typeof value.paymentId !== 'string' ||
    !uuid.test(value.paymentId) ||
    !text(value.txid) ||
    typeof value.amountInCents !== 'string' ||
    !/^[1-9]\d{0,15}$/.test(value.amountInCents) ||
    !text(value.reason, 500) ||
    !STATES.includes(value.state as PartialRefundState) ||
    !instant(value.requestedAt) ||
    typeof value.executionId !== 'string' ||
    !uuid.test(value.executionId) ||
    !instant(value.startedAt) ||
    !nullableInstant(value.observedAt) ||
    !nullableInstant(value.completedAt) ||
    typeof value.providerRefundId !== 'string' ||
    !/^[A-Za-z0-9]{1,35}$/.test(value.providerRefundId) ||
    !(value.providerStatus === null || text(value.providerStatus))
  )
    throw new ValidationError('Devolução parcial persistida inválida')
  const state = value.state as PartialRefundState
  const versioned = Object.keys(value).length === 17
  if (
    versioned
      ? value.version !== 2 || !FamilyRefundAttributionSchema.safeParse(value.attribution).success
      : 'version' in value || 'attribution' in value
  )
    throw new ValidationError('Versão de atribuição da devolução inválida')
  const terminal = state === 'SUCCEEDED' || state === 'REJECTED'
  if (
    terminal !== (value.completedAt !== null) ||
    (terminal && (value.observedAt === null || value.providerStatus === null))
  )
    throw new ValidationError('Estado da devolução parcial é incoerente')
  return {
    ...(versioned
      ? { version: 2 as const, attribution: FamilyRefundAttributionSchema.parse(value.attribution) }
      : {}),
    id: value.id,
    key: value.key,
    consumerId: value.consumerId,
    paymentId: value.paymentId,
    txid: value.txid,
    amountInCents: value.amountInCents,
    reason: value.reason,
    state,
    requestedAt: value.requestedAt,
    executionId: value.executionId,
    startedAt: value.startedAt,
    observedAt: value.observedAt as string | null,
    completedAt: value.completedAt as string | null,
    providerRefundId: value.providerRefundId,
    providerStatus: value.providerStatus as string | null,
  }
}

/** Ausência é "nenhuma". Valor presente inválido nunca vira ausência. */
export function readPartialRefunds(value: unknown): PartialRefund[] {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > PARTIAL_REFUND_LIMIT)
    throw new ValidationError('Devoluções parciais persistidas inválidas')
  const refunds = value.map(readOne)
  if (
    new Set(refunds.map((item) => item.id)).size !== refunds.length ||
    new Set(refunds.map((item) => `${item.consumerId}\u0000${item.key}`)).size !== refunds.length ||
    new Set(refunds.map((item) => item.providerRefundId)).size !== refunds.length ||
    refunds.filter((item) => !partialRefundTerminal(item)).length > 1
  )
    throw new ValidationError('Devoluções parciais repetidas ou simultâneas')
  return refunds
}

/** Quanto já saiu ou pode estar saindo (toda devolução que não foi recusada). */
export function partialRefundCommittedCents(refunds: readonly PartialRefund[]): bigint {
  return refunds
    .filter((item) => item.state !== 'REJECTED')
    .reduce((sum, item) => sum + BigInt(item.amountInCents), 0n)
}

/** Quanto foi devolvido com prova do provedor. */
export function partialRefundSettledCents(refunds: readonly PartialRefund[]): bigint {
  return refunds
    .filter((item) => item.state === 'SUCCEEDED')
    .reduce((sum, item) => sum + BigInt(item.amountInCents), 0n)
}

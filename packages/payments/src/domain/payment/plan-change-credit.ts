import { type BillingPeriod, readBillingPeriod } from '@sistemazero/core/billing'
import type { PlanChangeCreditInput } from '@sistemazero/core/family-plan'
import { DomainError, ValidationError } from '../shared/errors'

export class CreditSourceBusyError extends DomainError {
  readonly code = 'CREDIT_SOURCE_BUSY'
  constructor() {
    super(
      'O valor desta captura já está reservado ou foi usado. Confira a troca e o pedido de estorno antes de continuar.',
    )
  }
}
export class CreditInUseError extends DomainError {
  readonly code = 'CREDIT_IN_USE'
  constructor() {
    super(
      'Esta captura financiou uma troca. Encerre a assinatura de destino e confirme a devolução integral dessa compra antes de estornar a origem.',
    )
  }
}

export interface PlanChangeCreditClaim {
  changeId: string
  sourcePaymentId: string
  consumerId: string
  accountId: string
  targetLeadId: string
  targetSubscriptionId: string
  targetIdempotencyKey: string
  targetRequestHash: string
  amountInCents: string
  sourceAmountInCents: string
  sourcePeriod: BillingPeriod
  state: 'RESERVED' | 'EXECUTING' | 'UNKNOWN' | 'APPLIED' | 'RELEASED'
  executionId: string | null
  createdAt: string
  startedAt: string | null
  observedAt: string | null
  targetPaymentId: string | null
  releaseReason: string | null
}
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
function id(value: unknown): value is string {
  return typeof value === 'string' && uuid.test(value)
}
function text(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}
function nullableText(value: unknown): value is string | null {
  return value === null || text(value)
}
function date(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  )
}
function state(value: unknown): value is PlanChangeCreditClaim['state'] {
  return (
    value === 'RESERVED' ||
    value === 'EXECUTING' ||
    value === 'UNKNOWN' ||
    value === 'APPLIED' ||
    value === 'RELEASED'
  )
}

export function assertPlanChangeCreditInput(value: PlanChangeCreditInput): void {
  if (
    !id(value.sourcePaymentId) ||
    !id(value.changeId) ||
    !id(value.accountId) ||
    !id(value.targetLeadId) ||
    typeof value.accountEmail !== 'string' ||
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.accountEmail) ||
    !Number.isSafeInteger(value.creditCents) ||
    value.creditCents < 1
  )
    throw new ValidationError('Fonte do crédito de troca inválida')
}

export function readPlanChangeCredit(value: unknown): PlanChangeCreditClaim | null {
  if (value === undefined) return null
  if (
    !record(value) ||
    !id(value.changeId) ||
    !id(value.sourcePaymentId) ||
    !text(value.consumerId) ||
    !id(value.accountId) ||
    !id(value.targetLeadId) ||
    !id(value.targetSubscriptionId) ||
    !text(value.targetIdempotencyKey) ||
    !text(value.targetRequestHash) ||
    typeof value.amountInCents !== 'string' ||
    !/^[1-9]\d*$/.test(value.amountInCents) ||
    typeof value.sourceAmountInCents !== 'string' ||
    !/^[1-9]\d*$/.test(value.sourceAmountInCents) ||
    !record(value.sourcePeriod) ||
    typeof value.sourcePeriod.startsAt !== 'string' ||
    typeof value.sourcePeriod.endsAt !== 'string' ||
    !state(value.state) ||
    !(value.executionId === null || id(value.executionId)) ||
    !date(value.createdAt) ||
    !(value.startedAt === null || date(value.startedAt)) ||
    !(value.observedAt === null || date(value.observedAt)) ||
    !(value.targetPaymentId === null || id(value.targetPaymentId)) ||
    !nullableText(value.releaseReason)
  )
    throw new ValidationError('Reserva de crédito persistida inválida')
  if (
    BigInt(value.amountInCents) > BigInt(value.sourceAmountInCents) ||
    (value.state === 'RESERVED' && (value.executionId !== null || value.startedAt !== null)) ||
    (['EXECUTING', 'UNKNOWN', 'APPLIED'].includes(value.state) &&
      (value.executionId === null || value.startedAt === null))
  )
    throw new ValidationError('Estado da reserva de crédito é incoerente')
  if (
    (value.state === 'APPLIED' && (value.targetPaymentId === null || value.observedAt === null)) ||
    (value.state === 'RELEASED' &&
      (![
        'BEFORE_TARGET_EXECUTION',
        'TARGET_REFUNDED_AND_CANCELED',
        'TARGET_UNPAID_AND_CANCELED',
      ].includes(String(value.releaseReason)) ||
        value.observedAt === null ||
        (value.releaseReason === 'BEFORE_TARGET_EXECUTION'
          ? value.executionId !== null || value.startedAt !== null
          : value.executionId === null ||
            value.startedAt === null ||
            value.targetPaymentId === null))) ||
    (value.state !== 'RELEASED' && value.releaseReason !== null)
  )
    throw new ValidationError('Reserva de crédito sem prova coerente de uso ou liberação')
  return {
    changeId: value.changeId,
    sourcePaymentId: value.sourcePaymentId,
    consumerId: value.consumerId,
    accountId: value.accountId,
    targetLeadId: value.targetLeadId,
    targetSubscriptionId: value.targetSubscriptionId,
    targetIdempotencyKey: value.targetIdempotencyKey,
    targetRequestHash: value.targetRequestHash,
    amountInCents: value.amountInCents,
    sourceAmountInCents: value.sourceAmountInCents,
    sourcePeriod: readBillingPeriod({
      startsAt: value.sourcePeriod.startsAt,
      endsAt: value.sourcePeriod.endsAt,
    }),
    state: value.state,
    executionId: value.executionId,
    createdAt: value.createdAt,
    startedAt: value.startedAt,
    observedAt: value.observedAt,
    targetPaymentId: value.targetPaymentId,
    releaseReason: value.releaseReason,
  }
}

export function readPlanChangeCreditHistory(value: unknown): PlanChangeCreditClaim[] {
  if (value === undefined) return []
  if (!Array.isArray(value)) throw new ValidationError('Histórico de crédito inválido')
  return value.map((item) => {
    const claim = readPlanChangeCredit(item)
    if (claim?.state !== 'RELEASED') throw new ValidationError('Histórico de crédito incoerente')
    return claim
  })
}

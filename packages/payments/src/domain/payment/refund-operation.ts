import { ValidationError } from '../shared/errors'

export type RefundOperationState =
  | 'EXECUTING'
  | 'UNKNOWN'
  | 'PENDING'
  | 'SUCCEEDED'
  | 'REJECTED'
  | 'SUPERSEDED'

/** Parte do agregado Payment: a versão/CAS e o outbox são os mesmos do pagamento. */
export interface RefundOperation {
  id: string
  paymentId: string
  consumerId: string
  state: RefundOperationState
  method: 'PIX' | 'CREDIT_CARD'
  provider: string
  providerPaymentId: string | null
  txid: string | null
  amountInCents: string
  currency: 'BRL'
  requestedAt: string
  executionId: string
  startedAt: string
  observedAt: string | null
  completedAt: string | null
  providerRefundId: string
  providerStatus: string | null
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function state(value: unknown): value is RefundOperationState {
  return (
    value === 'EXECUTING' ||
    value === 'UNKNOWN' ||
    value === 'PENDING' ||
    value === 'SUCCEEDED' ||
    value === 'SUPERSEDED' ||
    value === 'REJECTED'
  )
}
function nullableText(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && value.length > 0)
}
function instant(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  )
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Ausência é legado. Valor presente inválido nunca é reinterpretado como ausência. */
export function readRefundOperation(value: unknown): RefundOperation | null {
  if (value === undefined) return null
  if (
    !record(value) ||
    typeof value.id !== 'string' ||
    !uuid.test(value.id) ||
    typeof value.paymentId !== 'string' ||
    !uuid.test(value.paymentId) ||
    typeof value.consumerId !== 'string' ||
    value.consumerId.length === 0 ||
    !state(value.state) ||
    (value.method !== 'PIX' && value.method !== 'CREDIT_CARD') ||
    typeof value.provider !== 'string' ||
    value.provider.length === 0 ||
    !nullableText(value.providerPaymentId) ||
    !nullableText(value.txid) ||
    typeof value.amountInCents !== 'string' ||
    !/^[1-9]\d*$/.test(value.amountInCents) ||
    value.currency !== 'BRL' ||
    !instant(value.requestedAt) ||
    typeof value.executionId !== 'string' ||
    !uuid.test(value.executionId) ||
    !instant(value.startedAt) ||
    !(value.observedAt === null || instant(value.observedAt)) ||
    !(value.completedAt === null || instant(value.completedAt)) ||
    typeof value.providerRefundId !== 'string' ||
    value.providerRefundId.length === 0 ||
    !nullableText(value.providerStatus)
  )
    throw new ValidationError('Operação de estorno persistida inválida')
  if (
    (value.method === 'PIX' && value.txid === null) ||
    (value.method === 'CREDIT_CARD' && value.providerPaymentId === null) ||
    (value.state === 'SUCCEEDED' || value.state === 'REJECTED' || value.state === 'SUPERSEDED') !==
      (value.completedAt !== null)
  )
    throw new ValidationError('Estado da operação de estorno é incoerente')
  if (
    (value.state === 'SUCCEEDED' || value.state === 'REJECTED' || value.state === 'SUPERSEDED') &&
    (value.observedAt === null || value.providerStatus === null)
  )
    throw new ValidationError('Estorno terminal sem observação do provedor')
  return {
    id: value.id,
    paymentId: value.paymentId,
    consumerId: value.consumerId,
    state: value.state,
    method: value.method,
    provider: value.provider,
    providerPaymentId: value.providerPaymentId,
    txid: value.txid,
    amountInCents: value.amountInCents,
    currency: value.currency,
    requestedAt: value.requestedAt,
    executionId: value.executionId,
    startedAt: value.startedAt,
    observedAt: value.observedAt,
    completedAt: value.completedAt,
    providerRefundId: value.providerRefundId,
    providerStatus: value.providerStatus,
  }
}

export function assertRefundMetadataNotSupplied(
  metadata: Record<string, unknown> | undefined,
): void {
  if (
    metadata &&
    (Object.hasOwn(metadata, 'providerFinancialReview') ||
      Object.hasOwn(metadata, 'providerFinancialReviewLimit') ||
      Object.hasOwn(metadata, 'providerFullRefundEvidence') ||
      Object.hasOwn(metadata, 'refundOperation') ||
      Object.hasOwn(metadata, 'refundOperationHistory') ||
      Object.hasOwn(metadata, 'planChangeCredit') ||
      Object.hasOwn(metadata, 'planChangeCreditHistory') ||
      Object.hasOwn(metadata, 'planChangeCreditSource') ||
      Object.hasOwn(metadata, 'courseCredit') ||
      Object.hasOwn(metadata, 'courseCreditHistory'))
  )
    throw new ValidationError('Campos de operação de estorno são reservados ao sistema')
}

export function readRefundHistory(value: unknown): RefundOperation[] {
  if (value === undefined) return []
  if (!Array.isArray(value)) throw new ValidationError('Histórico de estorno persistido inválido')
  const result: RefundOperation[] = []
  for (const item of value) {
    const operation = readRefundOperation(item)
    if (operation?.state !== 'REJECTED')
      throw new ValidationError('Histórico de estorno incoerente')
    result.push(operation)
  }
  return result
}

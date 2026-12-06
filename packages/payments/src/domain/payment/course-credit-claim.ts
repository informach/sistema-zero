import { DomainError, ValidationError } from '../shared/errors'

/**
 * Crédito do curso avulso na primeira assinatura da família (proposta Família, "Regra proposta do
 * crédito"). A reserva mora no PRÓPRIO pagamento do curso (`metadata.courseCredit`), como a da
 * troca de plano: reservar, executar, aplicar, liberar e estornar disputam o mesmo CAS da linha do
 * pagamento, então uma compra gera no máximo um crédito e duas abas nunca gastam o mesmo valor.
 *
 * - RESERVED: o funil reservou para um pedido; nenhuma cobrança saiu ainda. Estorno do curso
 *   libera (`SOURCE_REFUNDED`) no mesmo CAS.
 * - EXECUTING: o funil vai mandar (ou mandou) as cobranças do pedido, identificadas pelas chaves
 *   de idempotência dele. Estorno do curso espera.
 * - APPLIED: a base foi financiada; o crédito está usado. Estorno do curso espera a conferência
 *   da equipe (incremento próprio).
 * - RELEASED: devolvido, com prova (`BEFORE_TARGET_EXECUTION`, `TARGETS_UNPAID` ou
 *   `SOURCE_REFUNDED`). Uma reserva liberada vai para `courseCreditHistory` quando outra nasce.
 */
export const COURSE_CREDIT_TARGET_LIMIT = 10

/**
 * Até quando, depois de iniciar, a primeira cobrança reduzida de uma assinatura financiada pelo
 * crédito ainda pode ser preparada e ativada. O pedido do funil despacha logo depois de iniciar;
 * uma criação atrasada além disso é recusada antes de qualquer efeito, e a reserva segue a régua
 * de devolução (ausência nunca libera pelo tempo).
 */
export const COURSE_CREDIT_CHARGE_AUTHORITY_MS = 60_000

export type CourseCreditReleaseReason =
  | 'BEFORE_TARGET_EXECUTION'
  | 'TARGETS_UNPAID'
  | 'SOURCE_REFUNDED'

export interface CourseCreditTarget {
  idempotencyKey: string
  chargeId: string
}

export interface CourseCreditClaim {
  id: string
  operationId: string
  consumerId: string
  sourcePaymentId: string
  orderId: string
  familyId: string
  ownerAccountId: string
  buyerAccountId: string
  amountInCents: string
  sourcePaidInCents: string
  targets: CourseCreditTarget[]
  targetPaymentIds: string[]
  state: 'RESERVED' | 'EXECUTING' | 'APPLIED' | 'RELEASED'
  createdAt: string
  startedAt: string | null
  observedAt: string | null
  releaseReason: CourseCreditReleaseReason | null
}

export class CourseCreditNotEligibleError extends DomainError {
  readonly code = 'COURSE_CREDIT_NOT_ELIGIBLE'
}
export class CourseCreditSourceBusyError extends DomainError {
  readonly code = 'COURSE_CREDIT_SOURCE_BUSY'
  constructor() {
    super('O crédito deste curso já está reservado ou foi usado em outro pedido.')
  }
}
export class CourseCreditFamilyTakenError extends DomainError {
  readonly code = 'COURSE_CREDIT_FAMILY_TAKEN'
  constructor() {
    super('A família já usou o crédito de um curso avulso.')
  }
}
export class CourseCreditConflictError extends DomainError {
  readonly code = 'COURSE_CREDIT_CONFLICT'
}
export class CourseCreditNotFoundError extends DomainError {
  readonly code = 'COURSE_CREDIT_NOT_FOUND'
  constructor() {
    super('Crédito do curso não encontrado.')
  }
}
export class CourseCreditReleasePendingError extends DomainError {
  readonly code = 'COURSE_CREDIT_RELEASE_PENDING'
  constructor() {
    super('Ainda não dá para provar que as cobranças do pedido não foram pagas. Tente de novo.')
  }
}
export class CourseCreditInUseError extends DomainError {
  readonly code = 'COURSE_CREDIT_IN_USE'
  constructor() {
    super(
      'O crédito deste curso está financiando a assinatura de uma família. Confira o pedido antes de estornar o curso.',
    )
  }
}

export class CourseCreditRefundAcknowledgmentRequiredError extends DomainError {
  readonly code = 'COURSE_CREDIT_REFUND_ACK_REQUIRED'
  constructor() {
    super(
      'O crédito deste curso já abateu a assinatura de uma família. Confira o pedido ligado e confirme que viu antes de estornar o curso.',
    )
  }
}

/**
 * Estorno de um curso cujo crédito JÁ foi aplicado (proposta Família: "Se já houve uso, vincular
 * os pedidos para conciliação e tratamento dos direitos aplicáveis, sem criar cobrança automática
 * de surpresa"). A equipe confere o pedido que usou o crédito; o registro liga o estorno ao pedido
 * e diz quem conferiu. A reserva continua APPLIED: o desconto aconteceu, e nenhuma cobrança nova
 * nasce daqui.
 */
export interface CourseCreditRefundAcknowledgment {
  claimId: string
  orderId: string
  familyId: string
  amountInCents: string
  actorId: string
  acknowledgedAt: string
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const STATES = ['RESERVED', 'EXECUTING', 'APPLIED', 'RELEASED'] as const
const REASONS = ['BEFORE_TARGET_EXECUTION', 'TARGETS_UNPAID', 'SOURCE_REFUNDED'] as const

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function id(value: unknown): value is string {
  return typeof value === 'string' && uuid.test(value)
}
function text(value: unknown, max = 200): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= max
}
function cents(value: unknown): value is string {
  return typeof value === 'string' && /^[1-9]\d{0,15}$/.test(value)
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

export function readCourseCreditTargets(value: unknown): CourseCreditTarget[] {
  if (!Array.isArray(value) || value.length > COURSE_CREDIT_TARGET_LIMIT)
    throw new ValidationError('Cobranças do crédito do curso inválidas')
  const targets = value.map((item) => {
    if (!record(item) || !text(item.idempotencyKey) || !id(item.chargeId))
      throw new ValidationError('Cobrança do crédito do curso inválida')
    return { idempotencyKey: item.idempotencyKey, chargeId: item.chargeId }
  })
  if (
    new Set(targets.map((item) => item.idempotencyKey)).size !== targets.length ||
    new Set(targets.map((item) => item.chargeId)).size !== targets.length
  )
    throw new ValidationError('Cobrança repetida no crédito do curso')
  return targets
}

export function readCourseCreditClaim(value: unknown): CourseCreditClaim | null {
  if (value === undefined) return null
  if (
    !record(value) ||
    !id(value.id) ||
    !id(value.operationId) ||
    !text(value.consumerId) ||
    !id(value.sourcePaymentId) ||
    !id(value.orderId) ||
    !id(value.familyId) ||
    !id(value.ownerAccountId) ||
    !id(value.buyerAccountId) ||
    !cents(value.amountInCents) ||
    !cents(value.sourcePaidInCents) ||
    !Array.isArray(value.targetPaymentIds) ||
    !value.targetPaymentIds.every(id) ||
    !STATES.includes(value.state as CourseCreditClaim['state']) ||
    !instant(value.createdAt) ||
    !nullableInstant(value.startedAt) ||
    !nullableInstant(value.observedAt) ||
    !(value.releaseReason === null || REASONS.includes(value.releaseReason as never))
  )
    throw new ValidationError('Reserva do crédito do curso persistida inválida')
  const targets = readCourseCreditTargets(value.targets)
  const state = value.state as CourseCreditClaim['state']
  const reason = value.releaseReason as CourseCreditReleaseReason | null
  const started = value.startedAt !== null
  if (
    BigInt(value.amountInCents) > BigInt(value.sourcePaidInCents) ||
    (state === 'RESERVED' && (started || targets.length > 0 || value.observedAt !== null)) ||
    (state === 'EXECUTING' && (!started || targets.length === 0 || value.observedAt !== null)) ||
    (state === 'APPLIED' &&
      (value.observedAt === null ||
        value.targetPaymentIds.length !== targets.length ||
        started !== targets.length > 0)) ||
    (state === 'RELEASED' &&
      (reason === null ||
        value.observedAt === null ||
        (reason !== 'TARGETS_UNPAID' && started) ||
        (reason === 'TARGETS_UNPAID' && !started))) ||
    (state !== 'RELEASED' && reason !== null) ||
    (state !== 'APPLIED' && value.targetPaymentIds.length > 0)
  )
    throw new ValidationError('Estado da reserva do crédito do curso é incoerente')
  return {
    id: value.id,
    operationId: value.operationId,
    consumerId: value.consumerId,
    sourcePaymentId: value.sourcePaymentId,
    orderId: value.orderId,
    familyId: value.familyId,
    ownerAccountId: value.ownerAccountId,
    buyerAccountId: value.buyerAccountId,
    amountInCents: value.amountInCents,
    sourcePaidInCents: value.sourcePaidInCents,
    targets,
    targetPaymentIds: [...value.targetPaymentIds],
    state,
    createdAt: value.createdAt,
    startedAt: value.startedAt as string | null,
    observedAt: value.observedAt as string | null,
    releaseReason: reason,
  }
}

export function readCourseCreditHistory(value: unknown): CourseCreditClaim[] {
  if (value === undefined) return []
  if (!Array.isArray(value)) throw new ValidationError('Histórico do crédito do curso inválido')
  return value.map((item) => {
    const claim = readCourseCreditClaim(item)
    if (claim?.state !== 'RELEASED')
      throw new ValidationError('Histórico do crédito do curso incoerente')
    return claim
  })
}

/** A cobrança do pedido que o crédito financia (plano mensal: a primeira cobrança da base). */
export interface CourseCreditFundedCharge {
  consumerId: string
  orderId: string
  idempotencyKey: string
  chargeId: string
  creditInCents: bigint
}

/**
 * O crédito autoriza uma primeira cobrança reduzida só quando está EXECUTING para o mesmo pedido,
 * com esta cobrança entre as registradas, o valor exato do desconto e dentro do prazo de autoridade.
 */
export function courseCreditAuthorizesCharge(
  claim: CourseCreditClaim | null,
  charge: CourseCreditFundedCharge,
  now: Date,
): boolean {
  if (
    !claim ||
    claim.state !== 'EXECUTING' ||
    claim.consumerId !== charge.consumerId ||
    claim.orderId !== charge.orderId ||
    BigInt(claim.amountInCents) !== charge.creditInCents ||
    !claim.targets.some(
      (target) =>
        target.idempotencyKey === charge.idempotencyKey && target.chargeId === charge.chargeId,
    )
  )
    return false
  const elapsed = now.getTime() - Date.parse(claim.startedAt ?? '')
  return Number.isFinite(elapsed) && elapsed >= 0 && elapsed < COURSE_CREDIT_CHARGE_AUTHORITY_MS
}

export function readCourseCreditRefundAcknowledgment(
  value: unknown,
): CourseCreditRefundAcknowledgment | null {
  if (value === undefined) return null
  if (
    !record(value) ||
    Object.keys(value).length !== 6 ||
    !id(value.claimId) ||
    !id(value.orderId) ||
    !id(value.familyId) ||
    !cents(value.amountInCents) ||
    !text(value.actorId) ||
    !instant(value.acknowledgedAt)
  )
    throw new ValidationError('Conferência do estorno do curso persistida inválida')
  return {
    claimId: value.claimId,
    orderId: value.orderId,
    familyId: value.familyId,
    amountInCents: value.amountInCents,
    actorId: value.actorId,
    acknowledgedAt: value.acknowledgedAt,
  }
}

/** Uma operação e um id de reserva continuam únicos quando o recibo vira histórico. */
export function readCourseCreditClaims(
  metadata: Readonly<Record<string, unknown>>,
): CourseCreditClaim[] {
  const current = readCourseCreditClaim(metadata.courseCredit)
  const claims = [
    ...readCourseCreditHistory(metadata.courseCreditHistory),
    ...(current ? [current] : []),
  ]
  if (
    new Set(claims.map((claim) => claim.id.toLowerCase())).size !== claims.length ||
    new Set(
      claims.map((claim) => JSON.stringify([claim.consumerId, claim.operationId.toLowerCase()])),
    ).size !== claims.length
  )
    throw new ValidationError('Chaves históricas do crédito do curso são ambíguas')
  return claims
}

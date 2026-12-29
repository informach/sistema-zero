import {
  type BillingPeriod,
  readSubscriptionCycleAccess,
  type SubscriptionCycleAccess,
} from '@sistemazero/core/billing'
import type { FamilyRefundScope } from '@sistemazero/core/commerce/family-refund-attribution'
import { type PlanChangeCreditInput, planChangeCredit } from '@sistemazero/core/family-plan'
import { AggregateRoot } from '../shared/aggregate-root'
import { InvalidStateTransitionError, ValidationError } from '../shared/errors'
import { type Address, Customer } from '../value-objects/customer'
import type { IdempotencyKey } from '../value-objects/idempotency-key'
import { type Currency, Money } from '../value-objects/money'
import {
  type CardData,
  PaymentMethod,
  type PaymentMethodType,
} from '../value-objects/payment-method'
import {
  type Chargeback,
  type ChargebackObservation,
  type ChargebackReview,
  type ChargebackReviewReason,
  readChargeback,
  readChargebackReview,
} from './chargeback'
import {
  type CourseCreditClaim,
  CourseCreditConflictError,
  CourseCreditInUseError,
  CourseCreditNotEligibleError,
  CourseCreditNotFoundError,
  type CourseCreditRefundAcknowledgment,
  CourseCreditRefundAcknowledgmentRequiredError,
  CourseCreditSourceBusyError,
  type CourseCreditTarget,
  readCourseCreditClaim,
  readCourseCreditClaims,
  readCourseCreditHistory,
  readCourseCreditRefundAcknowledgment,
  readCourseCreditTargets,
} from './course-credit-claim'
import {
  assertFamilyRefundBounds,
  resolveFamilyRefundAttribution,
  sameRefundAttribution,
} from './family-refund-attribution'
import {
  PARTIAL_REFUND_LIMIT,
  type PartialRefund,
  PartialRefundConflictError,
  PartialRefundNotSupportedError,
  partialRefundCommittedCents,
  partialRefundSettledCents,
  partialRefundTerminal,
  readPartialRefunds,
} from './partial-refund'
import {
  PaymentCreatedEvent,
  PaymentExpiredEvent,
  PaymentFailedEvent,
  PaymentPaidEvent,
  PaymentPartiallyRefundedEvent,
  PaymentPartialRefundUpdatedEvent,
  PaymentRefundedEvent,
  PaymentSubscriptionPeriodConfirmedEvent,
} from './payment.events'
import { canTransition, PaymentStatus } from './payment.status'
import {
  confirmPeriodAuthority,
  type PeriodConfirmationAudit,
  type PeriodConfirmationAuthority,
} from './period-confirmation'
import {
  assertPlanChangeCreditInput,
  CreditInUseError,
  CreditSourceBusyError,
  type PlanChangeCreditClaim,
  readPlanChangeCredit,
  readPlanChangeCreditHistory,
} from './plan-change-credit'
import {
  assertRefundMetadataNotSupplied,
  type RefundOperation,
  readRefundHistory,
  readRefundOperation,
} from './refund-operation'

/** Dados do QR Code Pix retornados pelo provedor. */
export interface PixQrCode {
  copiaECola: string
  imagemQrcodeBase64?: string
  locationId?: string
}

/** Dados do boleto retornados pelo provedor (linha digitável, código de barras, PDF). */
export interface BoletoDetails {
  barcode: string
  digitableLine: string
  pdfUrl: string
}

/**
 * Parâmetros da cobrança de boleto informados na requisição. Persistidos no
 * agregado para que a criação **assíncrona** (ChargeCreationWorker) consiga
 * emitir o boleto depois, com os mesmos dados (vencimento, multa/juros, etc.).
 */
export interface BoletoRequest {
  /** Vencimento já resolvido (YYYY-MM-DD) no momento da requisição. */
  dueDate: string
  fine?: number
  interest?: number
  discount?: number
  message?: string
  daysToWriteOff?: number
}

interface CustomerSnapshot {
  name: string
  email: string
  document: string
  phone?: string
  address?: Address
}

/** Representação serializável do agregado, usada pela camada de persistência. */
export interface PaymentSnapshot {
  priorFailureReason: string | null
  priorFailedAt: Date | null
  cycleAccess: SubscriptionCycleAccess | null
  periodConfirmation: PeriodConfirmationAudit | null
  id: string
  /** Versão para controle de concorrência otimista (bumped a cada gravação). */
  version: number
  consumerId: string
  amountInCents: bigint
  currency: Currency
  methodType: PaymentMethodType
  card: CardData | null
  status: PaymentStatus
  provider: string
  idempotencyKey: string
  providerPaymentId: string | null
  txid: string | null
  pixQrCode: PixQrCode | null
  boleto: BoletoDetails | null
  boletoRequest: BoletoRequest | null
  customer: CustomerSnapshot | null
  description: string | null
  metadata: Record<string, unknown>
  failureReason: string | null
  /** Assinatura-pai quando este pagamento é um ciclo recorrente (senão null). */
  subscriptionId: string | null
  createdAt: Date
  updatedAt: Date
  paidAt: Date | null
  expiresAt: Date | null
}

interface PaymentState {
  priorFailureReason: string | null
  priorFailedAt: Date | null
  cycleAccess: SubscriptionCycleAccess | null
  periodConfirmation: PeriodConfirmationAudit | null
  version: number
  consumerId: string
  amount: Money
  method: PaymentMethod
  status: PaymentStatus
  provider: string
  idempotencyKey: string
  providerPaymentId: string | null
  txid: string | null
  pixQrCode: PixQrCode | null
  boleto: BoletoDetails | null
  boletoRequest: BoletoRequest | null
  customer: Customer | null
  description: string | null
  metadata: Record<string, unknown>
  failureReason: string | null
  subscriptionId: string | null
  createdAt: Date
  updatedAt: Date
  paidAt: Date | null
  expiresAt: Date | null
}

/**
 * Raiz do agregado de pagamento. Concentra as invariantes e a máquina de
 * estados; transições inválidas lançam erro de domínio. Eventos de domínio são
 * acumulados e drenados pela camada de aplicação.
 */
export class PaymentAggregate extends AggregateRoot<string> {
  private constructor(
    id: string,
    private readonly state: PaymentState,
    /** true = ainda não persistido (INSERT); false = carregado do banco (UPDATE). */
    private readonly _isNew: boolean,
  ) {
    super(id)
  }

  /** Cria um novo pagamento no estado PENDING e registra o evento de criação. */
  static create(input: {
    id?: string
    consumerId: string
    amount: Money
    method: PaymentMethod
    idempotencyKey: IdempotencyKey
    customer?: Customer
    description?: string
    metadata?: Record<string, unknown>
    /** Parâmetros do boleto (persistidos p/ criação assíncrona). */
    boletoRequest?: BoletoRequest
    /** Assinatura-pai quando este pagamento é um ciclo recorrente. */
    subscriptionId?: string
  }): PaymentAggregate {
    if (!input.amount.isPositive()) {
      throw new ValidationError('Valor do pagamento deve ser positivo')
    }
    if (!input.consumerId) {
      throw new ValidationError('consumerId é obrigatório')
    }
    assertRefundMetadataNotSupplied(input.metadata)
    assertFamilyRefundBounds(input.metadata ?? {}, input.amount.amountInCents, [])

    const id = input.id ?? crypto.randomUUID()
    const now = new Date()

    const payment = new PaymentAggregate(
      id,
      {
        version: 0,
        cycleAccess: null,
        periodConfirmation: null,
        priorFailureReason: null,
        priorFailedAt: null,
        consumerId: input.consumerId,
        amount: input.amount,
        method: input.method,
        status: PaymentStatus.PENDING,
        provider: 'EFI',
        idempotencyKey: input.idempotencyKey.value,
        providerPaymentId: null,
        txid: null,
        pixQrCode: null,
        boleto: null,
        boletoRequest: input.boletoRequest ?? null,
        customer: input.customer ?? null,
        description: input.description ?? null,
        // Cópia defensiva: guardar a referência do caller permitiria mutação
        // por fora da fronteira do agregado (aliasing).
        metadata: { ...(input.metadata ?? {}) },
        failureReason: null,
        subscriptionId: input.subscriptionId ?? null,
        createdAt: now,
        updatedAt: now,
        paidAt: null,
        expiresAt: null,
      },
      true,
    )

    payment.addEvent(
      new PaymentCreatedEvent(id, {
        consumerId: input.consumerId,
        amountInCents: input.amount.amountInCents.toString(),
        currency: input.amount.currency,
        method: input.method.type,
        idempotencyKey: input.idempotencyKey.value,
      }),
    )

    return payment
  }

  /**
   * Reconstrói o agregado a partir do estado persistido (sem emitir eventos).
   * Reconstituição CONFIA no estado já validado na entrada — não revalida regras
   * de negócio (um endurecimento futuro de validação não pode tornar um
   * pagamento já persistido ilegível/inestornável) — mas falha ALTO em estado
   * estruturalmente impossível, em vez de mascarar corrupção.
   */
  static restore(snapshot: PaymentSnapshot): PaymentAggregate {
    const credit = readPlanChangeCredit(snapshot.metadata.planChangeCredit)
    for (const claim of [
      ...readPlanChangeCreditHistory(snapshot.metadata.planChangeCreditHistory),
      ...(credit ? [credit] : []),
    ])
      if (
        claim.sourcePaymentId !== snapshot.id ||
        claim.consumerId !== snapshot.consumerId ||
        claim.sourceAmountInCents !== snapshot.amountInCents.toString() ||
        snapshot.cycleAccess?.kind !== 'VERIFIED_PERIOD' ||
        claim.sourcePeriod.startsAt !== snapshot.cycleAccess.period.startsAt ||
        claim.sourcePeriod.endsAt !== snapshot.cycleAccess.period.endsAt
      )
        throw new ValidationError('Fonte financeira da reserva de crédito foi alterada')
    for (const claim of readCourseCreditClaims(snapshot.metadata))
      if (
        claim.sourcePaymentId !== snapshot.id ||
        claim.consumerId !== snapshot.consumerId ||
        claim.sourcePaidInCents !== snapshot.amountInCents.toString()
      )
        throw new ValidationError('Fonte financeira do crédito do curso foi alterada')
    const refund = readRefundOperation(snapshot.metadata.refundOperation)
    const chargeback = readChargeback(snapshot.metadata.chargeback)
    readChargebackReview(snapshot.metadata.chargebackReview)
    // A contestação (MP-13) liquida o pagamento sem operação nossa: só com a operação recusada
    // (ou nenhuma), no próprio cartão e valor; o REFUNDED sem contestação segue a operação.
    if (
      chargeback &&
      (snapshot.status !== 'REFUNDED' ||
        snapshot.methodType !== 'CREDIT_CARD' ||
        chargeback.providerPaymentId !== snapshot.providerPaymentId ||
        chargeback.amountInCents !== snapshot.amountInCents.toString() ||
        (refund !== null && refund.state !== 'REJECTED'))
    )
      throw new ValidationError('Contestação e estado do pagamento são incoerentes')
    if (
      !chargeback &&
      refund &&
      (refund.state === 'SUCCEEDED') !== (snapshot.status === 'REFUNDED')
    )
      throw new ValidationError('Liquidação e estado da operação de estorno são incoerentes')
    for (const operation of [
      ...readRefundHistory(snapshot.metadata.refundOperationHistory),
      ...(refund ? [refund] : []),
    ])
      if (
        operation.paymentId !== snapshot.id ||
        operation.consumerId !== snapshot.consumerId ||
        operation.method !== snapshot.methodType ||
        operation.provider !== snapshot.provider ||
        operation.providerPaymentId !== snapshot.providerPaymentId ||
        operation.txid !== snapshot.txid ||
        operation.amountInCents !== snapshot.amountInCents.toString() ||
        operation.currency !== snapshot.currency
      )
        throw new ValidationError('Fonte financeira da operação de estorno foi alterada')
    const partials = readPartialRefunds(snapshot.metadata.partialRefunds)
    assertFamilyRefundBounds(snapshot.metadata, snapshot.amountInCents, partials)
    if (
      partials.some(
        (item) =>
          item.paymentId !== snapshot.id ||
          item.consumerId !== snapshot.consumerId ||
          item.txid !== snapshot.txid ||
          snapshot.methodType !== 'PIX',
      ) ||
      partialRefundCommittedCents(partials) > snapshot.amountInCents ||
      (partialRefundCommittedCents(partials) > 0n && refund !== null && refund.state !== 'REJECTED')
    )
      throw new ValidationError('Fonte financeira da devolução parcial foi alterada')
    const amount = Money.fromCents(snapshot.amountInCents, snapshot.currency)
    let method: PaymentMethod
    if (snapshot.methodType === 'CREDIT_CARD') {
      if (!snapshot.card) {
        // Sem fallback silencioso (cairia em PIX e um save regravaria o
        // methodType errado por cima — corrupção persistente).
        throw new Error(
          `Pagamento ${snapshot.id} é CREDIT_CARD mas não tem dados de cartão persistidos`,
        )
      }
      // O token NÃO é persistido (single-use, consumido na cobrança — ver
      // snapshotToRow) → reidrata via `storedCard`, que preserva as parcelas e
      // tolera linhas legadas com token.
      method = PaymentMethod.storedCard(snapshot.card)
    } else if (snapshot.methodType === 'BOLETO') {
      method = PaymentMethod.boleto()
    } else {
      method = PaymentMethod.pix()
    }
    const customer = snapshot.customer ? Customer.restore(snapshot.customer) : null

    return new PaymentAggregate(
      snapshot.id,
      {
        version: snapshot.version,
        cycleAccess: decodeCycleAccess(snapshot.cycleAccess),
        periodConfirmation: structuredClone(snapshot.periodConfirmation ?? null),
        priorFailureReason: snapshot.priorFailureReason ?? null,
        priorFailedAt: snapshot.priorFailedAt ? new Date(snapshot.priorFailedAt) : null,
        consumerId: snapshot.consumerId,
        amount,
        method,
        status: snapshot.status,
        provider: snapshot.provider,
        idempotencyKey: snapshot.idempotencyKey,
        providerPaymentId: snapshot.providerPaymentId,
        txid: snapshot.txid,
        pixQrCode: snapshot.pixQrCode,
        boleto: snapshot.boleto,
        boletoRequest: snapshot.boletoRequest,
        customer,
        description: snapshot.description,
        metadata: { ...snapshot.metadata },
        failureReason: snapshot.failureReason,
        subscriptionId: snapshot.subscriptionId,
        createdAt: snapshot.createdAt,
        updatedAt: snapshot.updatedAt,
        paidAt: snapshot.paidAt,
        expiresAt: snapshot.expiresAt,
      },
      false,
    )
  }

  // ── Comandos (transições de estado) ──────────────────────────────────────

  /**
   * Enriquecimento após o provedor criar a cobrança (id externo, txid, QR Code).
   * Não altera o status — o pagamento continua PENDING aguardando confirmação.
   */
  registerProviderCharge(input: {
    providerPaymentId: string
    txid?: string
    pixQrCode?: PixQrCode
    boleto?: BoletoDetails
    expiresAt?: Date
  }): void {
    if (this.state.status !== PaymentStatus.PENDING) {
      throw new InvalidStateTransitionError(
        `Não é possível anexar dados do provedor a um pagamento ${this.state.status}`,
      )
    }
    this.state.providerPaymentId = input.providerPaymentId
    if (input.txid !== undefined) this.state.txid = input.txid
    if (input.pixQrCode !== undefined) this.state.pixQrCode = input.pixQrCode
    if (input.boleto !== undefined) this.state.boleto = input.boleto
    if (input.expiresAt !== undefined) this.state.expiresAt = input.expiresAt
    this.touch()
  }

  markPaid(paidAt?: Date): void {
    // Idempotente: se já está pago, não reprocessa nem reemite evento.
    if (this.state.status === PaymentStatus.PAID) return
    this.transitionTo(PaymentStatus.PAID)
    this.recordPaid(paidAt)
  }

  /**
   * Liquidação de um ciclo após retry confirmado no provedor. Uma recusa de
   * cartão não encerra a cobrança na Efí. A exceção é restrita ao MESMO ciclo,
   * assinatura, provedor e valor; não altera as transições dos pagamentos avulsos.
   * O chamador deve obter a confirmação na fonte, nunca no corpo do webhook.
   */
  confirmSubscriptionChargePaid(input: {
    access?: SubscriptionCycleAccess
    subscriptionId: string
    provider: string
    providerPaymentId: string
    amount: Money
    paidAt?: Date
  }): void {
    if (
      !this.state.subscriptionId ||
      this.state.subscriptionId !== input.subscriptionId ||
      this.state.method.type !== 'CREDIT_CARD' ||
      this.state.provider !== input.provider ||
      !this.state.providerPaymentId ||
      this.state.providerPaymentId !== input.providerPaymentId ||
      this.state.amount.currency !== input.amount.currency ||
      this.state.amount.amountInCents !== input.amount.amountInCents
    ) {
      throw new ValidationError('Confirmação não corresponde ao ciclo de assinatura')
    }
    if (this.state.status === PaymentStatus.PAID) return
    if (input.access) this.state.cycleAccess = decodeCycleAccess(input.access)
    else
      this.state.cycleAccess = { version: 1, kind: 'REVIEW_REQUIRED', reason: 'PERIOD_UNAVAILABLE' }
    if (this.state.status !== PaymentStatus.FAILED) {
      this.markPaid(input.paidAt)
      return
    }
    this.state.priorFailureReason = this.state.failureReason
    this.state.priorFailedAt = new Date(this.state.updatedAt)
    this.state.status = PaymentStatus.PAID
    this.state.failureReason = null
    this.touch()
    this.recordPaid(input.paidAt)
  }

  private recordPaid(paidAt?: Date): void {
    // Defesa em profundidade: um `Date` inválido (timestamp garbage do provedor)
    // faria `toISOString()` abaixo lançar e travaria a confirmação. Cai para "agora".
    this.state.paidAt = paidAt && !Number.isNaN(paidAt.getTime()) ? paidAt : new Date()
    this.addEvent(
      new PaymentPaidEvent(this.id, {
        consumerId: this.state.consumerId,
        providerPaymentId: this.state.providerPaymentId,
        txid: this.state.txid,
        paidAt: this.state.paidAt.toISOString(),
        subscriptionId: this.state.subscriptionId,
        ...(this.state.cycleAccess ? { cycleAccess: structuredClone(this.state.cycleAccess) } : {}),
      }),
    )
  }

  markFailed(reason: string): void {
    // Idempotente (como `markPaid`): sob entrega ≥1 vez, re-marcar um estado
    // terminal já alcançado é no-op — não lança nem reemite evento.
    if (this.state.status === PaymentStatus.FAILED) return
    this.transitionTo(PaymentStatus.FAILED)
    this.state.failureReason = reason
    this.addEvent(
      new PaymentFailedEvent(this.id, {
        consumerId: this.state.consumerId,
        reason,
        subscriptionId: this.state.subscriptionId,
      }),
    )
  }

  /** Resolves access evidence without emitting a second financial receipt. */
  confirmSubscriptionPeriod(
    period: BillingPeriod,
    now: Date,
    authority: PeriodConfirmationAuthority,
  ): void {
    if (
      this.state.status !== PaymentStatus.PAID ||
      !this.state.subscriptionId ||
      this.state.method.type !== 'CREDIT_CARD' ||
      !this.state.paidAt ||
      !Number.isFinite(now.getTime())
    )
      throw new ValidationError('Pagamento não permite conferir período da assinatura')
    const access = decodeCycleAccess({ version: 1, kind: 'VERIFIED_PERIOD', period })
    if (access?.kind !== 'VERIFIED_PERIOD') throw new ValidationError('Período inválido')
    if (this.state.cycleAccess?.kind === 'VERIFIED_PERIOD') {
      if (
        this.state.cycleAccess.period.startsAt === period.startsAt &&
        this.state.cycleAccess.period.endsAt === period.endsAt
      )
        return
      throw new ValidationError('Período já confirmado não pode ser substituído')
    }
    this.state.periodConfirmation = confirmPeriodAuthority(
      authority,
      now,
      this.state.cycleAccess?.kind === 'REVIEW_REQUIRED'
        ? this.state.cycleAccess.reason
        : 'INITIAL_PERIOD_UNAVAILABLE',
    )
    this.state.cycleAccess = access
    this.touch()
    this.addEvent(
      new PaymentSubscriptionPeriodConfirmedEvent(this.id, {
        consumerId: this.state.consumerId,
        subscriptionId: this.state.subscriptionId,
        paidAt: this.state.paidAt.toISOString(),
        cycleAccess: structuredClone(access),
      }),
    )
  }

  markExpired(): void {
    // Idempotente (como `markPaid`).
    if (this.state.status === PaymentStatus.EXPIRED) return
    this.transitionTo(PaymentStatus.EXPIRED)
    this.addEvent(new PaymentExpiredEvent(this.id, { consumerId: this.state.consumerId }))
  }

  /**
   * Marca como estornado (PAID → REFUNDED). Opcionalmente registra os dados do
   * estorno em `metadata` (id da devolução no provedor + data) — sem coluna nova.
   */
  refund(info?: { providerRefundId?: string; refundedAt?: Date }): void {
    if (this.refundOperation && this.refundOperation.state !== 'SUCCEEDED')
      throw new ValidationError('O provedor ainda não confirmou o estorno')
    this.transitionTo(PaymentStatus.REFUNDED)
    if (info?.providerRefundId || info?.refundedAt) {
      this.state.metadata = {
        ...this.state.metadata,
        ...(info.refundedAt ? { refundedAt: info.refundedAt.toISOString() } : {}),
        ...(info.providerRefundId ? { providerRefundId: info.providerRefundId } : {}),
      }
    }
    this.recordRefunded('refund', info?.refundedAt ?? new Date())
  }

  /** O mesmo aviso para o estorno e a contestação: o consumidor revoga pelo mesmo caminho. */
  private recordRefunded(cause: 'refund' | 'chargeback', refundedAt: Date): void {
    this.addEvent(
      new PaymentRefundedEvent(this.id, {
        consumerId: this.state.consumerId,
        subscriptionId: this.state.subscriptionId,
        refundedAt: refundedAt.toISOString(),
        cause,
        ...(this.state.cycleAccess ? { cycleAccess: structuredClone(this.state.cycleAccess) } : {}),
      }),
    )
  }

  get refundOperation(): RefundOperation | null {
    return readRefundOperation(this.state.metadata.refundOperation)
  }

  get chargeback(): Chargeback | null {
    return readChargeback(this.state.metadata.chargeback)
  }

  get chargebackReview(): ChargebackReview | null {
    return readChargebackReview(this.state.metadata.chargebackReview)
  }

  /**
   * Contestação no cartão (chargeback, MP-13) comprovada pela observação estrita da cobrança na
   * Efí: mesmo `charge_id`, mesmo valor e status `CONTESTED`. O dinheiro saiu, então o pagamento
   * vai a REFUNDED e emite o MESMO `payment.refunded` do estorno (com `cause: 'chargeback'`): o
   * funil revoga só o que este pagamento concedeu, pelo caminho do estorno, e o fiscal trata a nota
   * como no estorno. Idempotente: a contestação já registrada (ou o pagamento já estornado) não
   * muda nada. Fica para a conferência, sem mudar o status, quando há um estorno nosso ainda sem
   * desfecho ou um crédito financiado por este pagamento que não foi devolvido.
   */
  recordChargeback(
    observation: ChargebackObservation,
    now: Date,
  ): 'settled' | 'review' | 'unchanged' {
    if (!Number.isFinite(now.getTime()))
      throw new ValidationError('Instante da contestação inválido')
    if (
      this.state.method.type !== 'CREDIT_CARD' ||
      !this.state.providerPaymentId ||
      observation.providerRefundId !== this.state.providerPaymentId ||
      observation.amountInCents !== this.state.amount.amountInCents ||
      observation.status !== 'CONTESTED'
    )
      throw new ValidationError('A contestação não corresponde a este pagamento')
    if (this.state.status === PaymentStatus.REFUNDED) return 'unchanged'
    if (this.state.status !== PaymentStatus.PAID)
      throw new ValidationError('Só um pagamento pago é contestado')
    const chargeback: Chargeback = {
      providerPaymentId: this.state.providerPaymentId,
      amountInCents: this.state.amount.amountInCents.toString(),
      providerStatus: 'CONTESTED',
      observedAt: now.toISOString(),
    }
    const operation = this.refundOperation
    const reason: ChargebackReviewReason | null =
      operation && operation.state !== 'REJECTED'
        ? 'REFUND_IN_FLIGHT'
        : (this.planChangeCredit && this.planChangeCredit.state !== 'RELEASED') ||
            this.courseCreditClaims.some((claim) => claim.state !== 'RELEASED')
          ? 'CREDIT_LINKED'
          : null
    if (reason) {
      if (this.chargebackReview?.reason === reason) return 'unchanged'
      this.state.metadata = { ...this.state.metadata, chargebackReview: { ...chargeback, reason } }
      this.state.updatedAt = new Date(now)
      return 'review'
    }
    this.transitionTo(PaymentStatus.REFUNDED)
    this.state.metadata = {
      ...this.state.metadata,
      chargeback,
      refundedAt: chargeback.observedAt,
    }
    this.state.updatedAt = new Date(now)
    this.recordRefunded('chargeback', now)
    return 'settled'
  }

  /**
   * Reserva integral exclusiva. Nova tentativa só após recusa comprovada, nunca UNKNOWN. Curso
   * cujo crédito já foi aplicado só é estornado com a conferência da equipe sobre o pedido ligado
   * (`courseCreditAcknowledgment`), gravada no mesmo CAS.
   */
  requestRefund(
    now: Date,
    courseCreditAcknowledgment?: Readonly<{ claimId: string; orderId: string; actorId: string }>,
  ): RefundOperation | null {
    const prior = this.refundOperation
    if (prior && prior.state !== 'REJECTED') return null
    // Depois de uma devolução por componente, o resto também sai por componente: o estorno
    // integral devolveria de novo o que já saiu.
    if (partialRefundCommittedCents(this.partialRefunds) > 0n)
      throw new PartialRefundConflictError(
        'Este pagamento já teve devolução por componente; continue pela devolução por componente.',
      )
    const credit = this.planChangeCredit
    if (credit && credit.state !== 'RELEASED') {
      if (credit.state !== 'RESERVED') throw new CreditInUseError()
      // Nenhum efeito foi autorizado: o mesmo CAS preempta a reserva e inicia refund.
      this.releaseUnstartedPlanChangeCredit(credit.changeId, credit.targetSubscriptionId, now)
    }
    const course = this.courseCredit
    if (
      courseCreditAcknowledgment &&
      (course?.state !== 'APPLIED' ||
        course.id !== courseCreditAcknowledgment.claimId ||
        course.orderId !== courseCreditAcknowledgment.orderId)
    )
      throw new CourseCreditConflictError(
        'O crédito do curso mudou desde a conferência. Abra a venda de novo antes de estornar.',
      )
    if (course?.state === 'APPLIED') {
      if (!courseCreditAcknowledgment) throw new CourseCreditRefundAcknowledgmentRequiredError()
      // Conferido com o mesmo leitor estrito ANTES de gravar: o que entra sempre volta a ler.
      const acknowledgment = readCourseCreditRefundAcknowledgment({
        claimId: course.id,
        orderId: course.orderId,
        familyId: course.familyId,
        amountInCents: course.amountInCents,
        actorId: courseCreditAcknowledgment.actorId,
        acknowledgedAt: now.toISOString(),
      })
      this.state.metadata = {
        ...this.state.metadata,
        courseCreditRefundAcknowledgment: acknowledgment,
      }
    } else if (course && course.state !== 'RELEASED') {
      // Estorno do curso invalida o crédito NÃO usado; com o pedido em andamento, espera.
      if (course.state !== 'RESERVED') throw new CourseCreditInUseError()
      this.state.metadata = {
        ...this.state.metadata,
        courseCredit: {
          ...course,
          state: 'RELEASED',
          releaseReason: 'SOURCE_REFUNDED',
          observedAt: now.toISOString(),
        },
      }
    }
    const method = this.state.method.type
    if (
      this.state.status !== 'PAID' ||
      (method !== 'PIX' && method !== 'CREDIT_CARD') ||
      (method === 'PIX' && !this.state.txid) ||
      (method === 'CREDIT_CARD' && !this.state.providerPaymentId)
    )
      throw new ValidationError('Pagamento não admite operação integral de estorno')
    const id = crypto.randomUUID()
    const providerRefundId =
      method === 'PIX' ? id.replaceAll('-', '') : this.state.providerPaymentId
    if (!providerRefundId) throw new ValidationError('Identificador financeiro do estorno ausente')
    const operation: RefundOperation = {
      id,
      paymentId: this.id,
      consumerId: this.state.consumerId,
      state: 'EXECUTING',
      method,
      provider: this.state.provider,
      providerPaymentId: this.state.providerPaymentId,
      txid: this.state.txid,
      amountInCents: this.state.amount.amountInCents.toString(),
      currency: this.state.amount.currency,
      requestedAt: now.toISOString(),
      executionId: crypto.randomUUID(),
      startedAt: now.toISOString(),
      observedAt: null,
      completedAt: null,
      providerStatus: null,
      providerRefundId,
    }
    const history = readRefundHistory(this.state.metadata.refundOperationHistory)
    this.state.metadata = {
      ...this.state.metadata,
      ...(prior ? { refundOperationHistory: [...history, prior] } : {}),
      refundOperation: operation,
    }
    this.state.updatedAt = new Date(now)
    return operation
  }

  observeRefund(
    executionId: string,
    state: 'UNKNOWN' | 'PENDING' | 'SUCCEEDED' | 'REJECTED',
    providerStatus: string,
    now: Date,
  ): boolean {
    const operation = this.refundOperation
    if (
      !operation ||
      operation.executionId !== executionId ||
      operation.state === 'SUCCEEDED' ||
      operation.state === 'REJECTED'
    )
      return false
    this.state.metadata = {
      ...this.state.metadata,
      refundOperation: {
        ...operation,
        state,
        observedAt: now.toISOString(),
        providerStatus,
        completedAt: state === 'SUCCEEDED' || state === 'REJECTED' ? now.toISOString() : null,
      },
    }
    this.state.updatedAt = new Date(now)
    if (state === 'SUCCEEDED')
      this.refund({ providerRefundId: operation.providerRefundId, refundedAt: now })
    return true
  }

  get partialRefunds(): PartialRefund[] {
    return readPartialRefunds(this.state.metadata.partialRefunds)
  }

  /**
   * Pede uma devolução parcial (só Pix) pela chave de quem pede: a mesma chave devolve a operação
   * já registrada, e outro valor com ela é conflito. Uma por vez, a soma nunca passa do pago, e
   * nunca junto do estorno integral nem de um crédito vivo financiado por este pagamento. A
   * execução identificada fica durável antes do efeito externo, como no estorno integral.
   */
  requestPartialRefund(
    input: Readonly<{
      consumerId: string
      key: string
      amountInCents: bigint
      reason: string
      attribution?: FamilyRefundScope
    }>,
    now: Date,
  ): { refund: PartialRefund; created: boolean } {
    const refunds = this.partialRefunds
    const same = refunds.find(
      (item) => item.consumerId === input.consumerId && item.key === input.key,
    )
    if (same) {
      if (
        same.amountInCents !== input.amountInCents.toString() ||
        same.reason !== input.reason ||
        !sameRefundAttribution(same.attribution, input.attribution)
      )
        throw new PartialRefundConflictError('Esta devolução já foi pedida com outro valor.')
      return { refund: same, created: false }
    }
    if (input.consumerId !== this.state.consumerId)
      throw new PartialRefundConflictError('O pagamento é de outro consumidor.')
    if (this.state.status !== 'PAID')
      throw new PartialRefundConflictError('Só um pagamento pago recebe devolução parcial.')
    const txid = this.state.txid
    if (this.state.method.type !== 'PIX' || !txid)
      throw new PartialRefundNotSupportedError(
        'A devolução parcial no cartão ainda não tem prova do valor devolvido pela operadora; trate com a equipe financeira.',
      )
    const integral = this.refundOperation
    if (integral && integral.state !== 'REJECTED')
      throw new PartialRefundConflictError('O pagamento tem um estorno integral em andamento.')
    const plan = this.planChangeCredit
    const course = this.courseCredit
    if ((plan && plan.state !== 'RELEASED') || (course && course.state !== 'RELEASED'))
      throw new PartialRefundConflictError(
        'O pagamento financia um crédito; confira o crédito antes de devolver.',
      )
    if (refunds.some((item) => !partialRefundTerminal(item)))
      throw new PartialRefundConflictError(
        'Outra devolução deste pagamento ainda não terminou. Tente de novo em instantes.',
      )
    if (refunds.length >= PARTIAL_REFUND_LIMIT)
      throw new PartialRefundConflictError('Devoluções demais neste pagamento; fale com a equipe.')
    if (
      input.amountInCents <= 0n ||
      partialRefundCommittedCents(refunds) + input.amountInCents > this.state.amount.amountInCents
    )
      throw new PartialRefundConflictError('A devolução passa do que resta deste pagamento.')
    const id = crypto.randomUUID()
    const attribution = resolveFamilyRefundAttribution(
      this.state.metadata,
      this.state.amount.amountInCents,
      input.attribution,
    )
    const refund = readPartialRefunds([
      {
        ...(attribution ? { version: 2, attribution } : {}),
        id,
        key: input.key,
        consumerId: input.consumerId,
        paymentId: this.id,
        txid,
        amountInCents: input.amountInCents.toString(),
        reason: input.reason,
        state: 'EXECUTING',
        requestedAt: now.toISOString(),
        executionId: crypto.randomUUID(),
        startedAt: now.toISOString(),
        observedAt: null,
        completedAt: null,
        providerRefundId: id.replaceAll('-', ''),
        providerStatus: null,
      },
    ])[0] as PartialRefund
    assertFamilyRefundBounds(this.state.metadata, this.state.amount.amountInCents, [
      ...refunds,
      refund,
    ])
    this.state.metadata = { ...this.state.metadata, partialRefunds: [...refunds, refund] }
    this.state.updatedAt = new Date(now)
    this.addEvent(
      new PaymentPartialRefundUpdatedEvent(this.id, {
        consumerId: this.state.consumerId,
        partialRefundId: refund.id,
      }),
    )
    return { refund, created: true }
  }

  /** Observação do provedor sobre a devolução parcial da execução dada; terminal não muda. */
  observePartialRefund(
    executionId: string,
    state: 'UNKNOWN' | 'PENDING' | 'SUCCEEDED' | 'REJECTED',
    providerStatus: string,
    now: Date,
  ): boolean {
    const refunds = this.partialRefunds
    const index = refunds.findIndex((item) => item.executionId === executionId)
    const current = refunds[index]
    if (!current || partialRefundTerminal(current)) return false
    const terminal = state === 'SUCCEEDED' || state === 'REJECTED'
    const next = refunds.map((item, position) =>
      position === index
        ? {
            ...item,
            state,
            observedAt: now.toISOString(),
            providerStatus,
            completedAt: terminal ? now.toISOString() : null,
          }
        : item,
    )
    const stored = readPartialRefunds(next)
    this.state.metadata = { ...this.state.metadata, partialRefunds: stored }
    this.state.updatedAt = new Date(now)
    this.addEvent(
      new PaymentPartialRefundUpdatedEvent(this.id, {
        consumerId: this.state.consumerId,
        partialRefundId: current.id,
      }),
    )
    // Só a liquidação provada vira evento: bônus e nota fiscal se ajustam pelo dinheiro que saiu.
    if (state === 'SUCCEEDED') {
      this.addEvent(
        new PaymentPartiallyRefundedEvent(this.id, {
          consumerId: this.state.consumerId,
          partialRefundId: current.id,
          amountInCents: current.amountInCents,
          settledRefundedInCents: partialRefundSettledCents(stored).toString(),
          paidAmountInCents: this.state.amount.amountInCents.toString(),
          completedAt: now.toISOString(),
        }),
      )
    }
    return true
  }

  get planChangeCredit(): PlanChangeCreditClaim | null {
    return readPlanChangeCredit(this.state.metadata.planChangeCredit)
  }

  reservePlanChangeCredit(
    input: PlanChangeCreditInput & {
      consumerId: string
      targetIdempotencyKey: string
      targetRequestHash: string
    },
    now: Date,
  ): { claim: PlanChangeCreditClaim; created: boolean } {
    assertPlanChangeCreditInput(input)
    const prior = this.planChangeCredit
    if (prior && prior.state !== 'RELEASED') {
      if (
        prior.changeId !== input.changeId ||
        prior.accountId !== input.accountId ||
        prior.targetLeadId !== input.targetLeadId ||
        prior.targetIdempotencyKey !== input.targetIdempotencyKey ||
        prior.targetRequestHash !== input.targetRequestHash ||
        prior.amountInCents !== String(input.creditCents)
      )
        throw new CreditSourceBusyError()
      return { claim: prior, created: false }
    }
    const refund = this.refundOperation
    const course = this.courseCredit
    if (
      this.state.status !== 'PAID' ||
      (refund && refund.state !== 'REJECTED') ||
      partialRefundCommittedCents(this.partialRefunds) > 0n ||
      (course && course.state !== 'RELEASED') ||
      input.sourcePaymentId !== this.id ||
      input.consumerId !== this.consumerId
    )
      throw new CreditSourceBusyError()
    const owner = this.state.metadata.accountUserId
    if (
      (owner !== undefined && owner !== input.accountId) ||
      (owner === undefined &&
        this.customer?.email.toLowerCase().trim() !== input.accountEmail.toLowerCase().trim())
    )
      throw new ValidationError('A captura não pertence à conta da troca')
    const access = this.state.cycleAccess
    if (
      access?.kind !== 'VERIFIED_PERIOD' ||
      this.amount.amountInCents > BigInt(Number.MAX_SAFE_INTEGER)
    )
      throw new ValidationError('Período da captura não comprovado')
    const credit = planChangeCredit({
      paidCents: Number(this.amount.amountInCents),
      periodStartsAt: access.period.startsAt,
      periodEndsAt: access.period.endsAt,
      now,
    })
    if (credit.creditCents !== input.creditCents)
      throw new ValidationError('O crédito mudou; confira a cotação da troca')
    const claim: PlanChangeCreditClaim = {
      changeId: input.changeId,
      sourcePaymentId: this.id,
      consumerId: this.consumerId,
      accountId: input.accountId,
      targetLeadId: input.targetLeadId,
      targetSubscriptionId: crypto.randomUUID(),
      targetIdempotencyKey: input.targetIdempotencyKey,
      targetRequestHash: input.targetRequestHash,
      amountInCents: String(input.creditCents),
      sourceAmountInCents: this.amount.amountInCents.toString(),
      sourcePeriod: access.period,
      state: 'RESERVED',
      executionId: null,
      createdAt: now.toISOString(),
      startedAt: null,
      observedAt: null,
      targetPaymentId: null,
      releaseReason: null,
    }
    this.state.metadata = {
      ...this.state.metadata,
      ...(prior
        ? {
            planChangeCreditHistory: [
              ...readPlanChangeCreditHistory(this.state.metadata.planChangeCreditHistory),
              prior,
            ],
          }
        : {}),
      planChangeCredit: claim,
    }
    this.state.updatedAt = new Date(now)
    return { claim, created: true }
  }

  startPlanChangeCredit(
    changeId: string,
    targetSubscriptionId: string,
    now: Date,
  ): PlanChangeCreditClaim | null {
    const claim = this.planChangeCredit
    if (
      !claim ||
      claim.changeId !== changeId ||
      claim.targetSubscriptionId !== targetSubscriptionId ||
      claim.state !== 'RESERVED' ||
      (this.refundOperation && this.refundOperation.state !== 'REJECTED')
    )
      return null
    const started: PlanChangeCreditClaim = {
      ...claim,
      state: 'EXECUTING',
      executionId: crypto.randomUUID(),
      startedAt: now.toISOString(),
    }
    this.state.metadata = { ...this.state.metadata, planChangeCredit: started }
    this.state.updatedAt = new Date(now)
    return started
  }

  releaseUnstartedPlanChangeCredit(
    changeId: string,
    targetSubscriptionId: string,
    now: Date,
  ): boolean {
    const claim = this.planChangeCredit
    if (
      !claim ||
      claim.changeId !== changeId ||
      claim.targetSubscriptionId !== targetSubscriptionId ||
      claim.state !== 'RESERVED'
    )
      return false
    this.state.metadata = {
      ...this.state.metadata,
      planChangeCredit: {
        ...claim,
        state: 'RELEASED',
        observedAt: now.toISOString(),
        releaseReason: 'BEFORE_TARGET_EXECUTION',
      },
    }
    this.state.updatedAt = new Date(now)
    return true
  }

  observePlanChangeCredit(
    changeId: string,
    targetSubscriptionId: string,
    executionId: string | null,
    state: 'UNKNOWN' | 'APPLIED',
    targetPaymentId: string | null,
    now: Date,
  ): boolean {
    const claim = this.planChangeCredit
    if (
      !claim ||
      claim.changeId !== changeId ||
      claim.targetSubscriptionId !== targetSubscriptionId ||
      !executionId ||
      claim.executionId !== executionId ||
      (claim.state !== 'EXECUTING' && claim.state !== 'UNKNOWN')
    )
      return false
    this.state.metadata = {
      ...this.state.metadata,
      planChangeCredit: { ...claim, state, targetPaymentId, observedAt: now.toISOString() },
    }
    this.state.updatedAt = new Date(now)
    return true
  }

  releaseRevertedPlanChangeCredit(
    changeId: string,
    targetSubscriptionId: string,
    targetPaymentId: string,
    reason: 'TARGET_REFUNDED_AND_CANCELED' | 'TARGET_UNPAID_AND_CANCELED',
    now: Date,
  ): boolean {
    const claim = this.planChangeCredit
    if (
      !claim ||
      claim.changeId !== changeId ||
      claim.targetSubscriptionId !== targetSubscriptionId ||
      claim.state === 'RELEASED'
    )
      return false
    this.state.metadata = {
      ...this.state.metadata,
      planChangeCredit: {
        ...claim,
        state: 'RELEASED',
        targetPaymentId,
        releaseReason: reason,
        observedAt: now.toISOString(),
      },
    }
    this.state.updatedAt = new Date(now)
    return true
  }

  get courseCreditRefundAcknowledgment(): CourseCreditRefundAcknowledgment | null {
    return readCourseCreditRefundAcknowledgment(
      this.state.metadata.courseCreditRefundAcknowledgment,
    )
  }

  get courseCredit(): CourseCreditClaim | null {
    return readCourseCreditClaim(this.state.metadata.courseCredit)
  }

  get courseCreditClaims(): readonly CourseCreditClaim[] {
    return readCourseCreditClaims(this.state.metadata)
  }

  courseCreditById(claimId: string): CourseCreditClaim | null {
    return (
      this.courseCreditClaims.find((claim) => claim.id.toLowerCase() === claimId.toLowerCase()) ??
      null
    )
  }

  courseCreditByOperation(consumerId: string, operationId: string): CourseCreditClaim | null {
    return (
      this.courseCreditClaims.find(
        (claim) =>
          claim.consumerId === consumerId &&
          claim.operationId.toLowerCase() === operationId.toLowerCase(),
      ) ?? null
    )
  }

  /**
   * Reserva o crédito do curso para um pedido da família. O pagamento confere o que é dele
   * (liquidado, sem estorno, avulso, titular identificado, valor até o pago); prazo do curso,
   * adultos, primeira assinatura e a base cotada são do funil (Members, Auth e cotação).
   */
  reserveCourseCredit(
    input: {
      operationId: string
      consumerId: string
      orderId: string
      familyId: string
      buyerAccountId: string
      amountCents: number
    },
    now: Date,
  ): { claim: CourseCreditClaim; created: boolean } {
    const replay = this.courseCreditByOperation(input.consumerId, input.operationId)
    if (replay) {
      if (
        replay.orderId !== input.orderId ||
        replay.familyId !== input.familyId ||
        replay.buyerAccountId !== input.buyerAccountId ||
        replay.amountInCents !== String(input.amountCents)
      )
        throw new CourseCreditConflictError('Esta operação já foi usada com outro pedido.')
      return { claim: replay, created: false }
    }
    const prior = this.courseCredit
    if (prior && prior.state !== 'RELEASED') {
      throw new CourseCreditSourceBusyError()
    }
    const plan = this.planChangeCredit
    if (plan && plan.state !== 'RELEASED') throw new CourseCreditSourceBusyError()
    const refund = this.refundOperation
    if (
      input.consumerId !== this.consumerId ||
      this.state.status !== 'PAID' ||
      (refund && refund.state !== 'REJECTED') ||
      partialRefundCommittedCents(this.partialRefunds) > 0n
    )
      throw new CourseCreditNotEligibleError(
        'O pagamento do curso não está liquidado, está em estorno ou é de outra origem.',
      )
    if (this.state.subscriptionId !== null)
      throw new CourseCreditNotEligibleError('Pagamento de assinatura não gera crédito de curso.')
    const owner = this.state.metadata.accountUserId
    if (
      typeof owner !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(owner)
    )
      throw new CourseCreditNotEligibleError('O pagamento do curso não tem titular identificado.')
    if (
      !Number.isSafeInteger(input.amountCents) ||
      input.amountCents < 1 ||
      BigInt(input.amountCents) > this.amount.amountInCents
    )
      throw new CourseCreditNotEligibleError('O crédito passa do valor pago pelo curso.')
    const claim: CourseCreditClaim = {
      id: crypto.randomUUID(),
      operationId: input.operationId,
      consumerId: input.consumerId,
      sourcePaymentId: this.id,
      orderId: input.orderId,
      familyId: input.familyId,
      ownerAccountId: owner,
      buyerAccountId: input.buyerAccountId,
      amountInCents: String(input.amountCents),
      sourcePaidInCents: this.amount.amountInCents.toString(),
      targets: [],
      targetPaymentIds: [],
      state: 'RESERVED',
      createdAt: now.toISOString(),
      startedAt: null,
      observedAt: null,
      releaseReason: null,
    }
    readCourseCreditClaim(claim)
    this.state.metadata = {
      ...this.state.metadata,
      ...(prior
        ? {
            courseCreditHistory: [
              ...readCourseCreditHistory(this.state.metadata.courseCreditHistory),
              prior,
            ],
          }
        : {}),
      courseCredit: claim,
    }
    this.state.updatedAt = new Date(now)
    return { claim, created: true }
  }

  /** Antes de mandar as cobranças do pedido: fixa as chaves que provam pagamento ou recusa. */
  startCourseCredit(
    claimId: string,
    targets: readonly CourseCreditTarget[],
    now: Date,
  ): { claim: CourseCreditClaim; changed: boolean } {
    const claim = this.courseCreditById(claimId)
    if (!claim || claim.id !== claimId) throw new CourseCreditNotFoundError()
    const fixed = readCourseCreditTargets(targets)
    if (fixed.length === 0)
      throw new CourseCreditConflictError('Um pedido sem cobrança aplica o crédito sem iniciar.')
    const same =
      claim.targets.length === fixed.length &&
      claim.targets.every(
        (item, index) =>
          item.idempotencyKey === fixed[index]?.idempotencyKey &&
          item.chargeId === fixed[index]?.chargeId,
      )
    if (claim.state !== 'RESERVED') {
      if ((claim.state === 'EXECUTING' || claim.state === 'APPLIED') && same)
        return { claim, changed: false }
      throw new CourseCreditConflictError('O crédito do curso não pode mais ser iniciado.')
    }
    const refund = this.refundOperation
    if (refund && refund.state !== 'REJECTED')
      throw new CourseCreditConflictError('O pagamento do curso está em estorno.')
    const started: CourseCreditClaim = {
      ...claim,
      state: 'EXECUTING',
      targets: fixed,
      startedAt: now.toISOString(),
    }
    this.state.metadata = { ...this.state.metadata, courseCredit: started }
    this.state.updatedAt = new Date(now)
    return { claim: started, changed: true }
  }

  /**
   * Uso único. Sem cobrança (o crédito cobre a base inteira), aplica direto da reserva; com
   * cobrança, só depois de iniciar e com os pagamentos de cada chave já conferidos pelo serviço.
   */
  applyCourseCredit(
    claimId: string,
    proof: { zeroCharge: true } | { targetPaymentIds: readonly string[] },
    now: Date,
  ): { claim: CourseCreditClaim; changed: boolean } {
    const claim = this.courseCreditById(claimId)
    if (!claim || claim.id !== claimId) throw new CourseCreditNotFoundError()
    if (claim.state === 'APPLIED') return { claim, changed: false }
    const zero = 'zeroCharge' in proof
    if (
      !(zero && claim.state === 'RESERVED') &&
      !(
        !zero &&
        claim.state === 'EXECUTING' &&
        proof.targetPaymentIds.length === claim.targets.length
      )
    )
      throw new CourseCreditConflictError('O crédito do curso não pode ser aplicado neste estado.')
    const applied: CourseCreditClaim = {
      ...claim,
      state: 'APPLIED',
      targetPaymentIds: zero ? [] : [...proof.targetPaymentIds],
      observedAt: now.toISOString(),
    }
    readCourseCreditClaim(applied)
    this.state.metadata = { ...this.state.metadata, courseCredit: applied }
    this.state.updatedAt = new Date(now)
    return { claim: applied, changed: true }
  }

  /** Devolve a reserva com a prova que o serviço conferiu; aplicado nunca volta por aqui. */
  releaseCourseCredit(
    claimId: string,
    reason: 'BEFORE_TARGET_EXECUTION' | 'TARGETS_UNPAID',
    now: Date,
  ): { claim: CourseCreditClaim; changed: boolean } {
    const claim = this.courseCreditById(claimId)
    if (!claim || claim.id !== claimId) throw new CourseCreditNotFoundError()
    if (claim.state === 'RELEASED') return { claim, changed: false }
    if (
      (claim.state === 'RESERVED' && reason !== 'BEFORE_TARGET_EXECUTION') ||
      (claim.state === 'EXECUTING' && reason !== 'TARGETS_UNPAID') ||
      claim.state === 'APPLIED'
    )
      throw new CourseCreditConflictError('O crédito do curso não pode ser devolvido neste estado.')
    const released: CourseCreditClaim = {
      ...claim,
      state: 'RELEASED',
      releaseReason: reason,
      observedAt: now.toISOString(),
    }
    this.state.metadata = { ...this.state.metadata, courseCredit: released }
    this.state.updatedAt = new Date(now)
    return { claim: released, changed: true }
  }

  /**
   * Registra divergência entre o valor PAGO no provedor e o valor cobrado
   * (`metadata.amountMismatch`) — NÃO muda o status (fica PENDING, revisão
   * manual) nem emite evento. Durável e contável: alimenta o contador de
   * `/metrics`/`/ops` e aparece no detalhe do pagamento no painel admin.
   * Idempotente: já flagado → no-op e retorna `false` (o chamador pula o save —
   * senão a reconciliação re-salvaria o mesmo flag a cada varredura).
   */
  flagAmountMismatch(info: { expectedInCents: bigint; paidInCents: bigint }): boolean {
    if (this.state.metadata.amountMismatch) return false
    this.state.metadata = {
      ...this.state.metadata,
      amountMismatch: {
        expected: info.expectedInCents.toString(),
        got: info.paidInCents.toString(),
        at: new Date().toISOString(),
      },
    }
    this.touch()
    return true
  }

  private transitionTo(target: PaymentStatus): void {
    if (!canTransition(this.state.status, target)) {
      throw new InvalidStateTransitionError(`Transição inválida: ${this.state.status} → ${target}`)
    }
    this.state.status = target
    this.touch()
  }

  private touch(): void {
    this.state.updatedAt = new Date()
  }

  // ── Consultas ─────────────────────────────────────────────────────────────

  /** Versão carregada (base do controle de concorrência otimista no `save`). */
  get version(): number {
    return this.state.version
  }

  /** true enquanto o agregado nunca foi persistido (decide INSERT vs UPDATE). */
  get isNew(): boolean {
    return this._isNew
  }

  get consumerId(): string {
    return this.state.consumerId
  }

  get amount(): Money {
    return this.state.amount
  }

  get cycleAccess(): SubscriptionCycleAccess | null {
    return structuredClone(this.state.cycleAccess)
  }

  get method(): PaymentMethod {
    return this.state.method
  }

  get status(): PaymentStatus {
    return this.state.status
  }

  get provider(): string {
    return this.state.provider
  }

  get idempotencyKey(): string {
    return this.state.idempotencyKey
  }

  get providerPaymentId(): string | null {
    return this.state.providerPaymentId
  }

  get txid(): string | null {
    return this.state.txid
  }

  get pixQrCode(): PixQrCode | null {
    return this.state.pixQrCode
  }

  get boleto(): BoletoDetails | null {
    return this.state.boleto
  }

  /** Dados seguros do cartão (token/bandeira/last4/parcelas) ou null se não for cartão. */
  get card(): CardData | null {
    return this.state.method.match<CardData | null>({
      pix: () => null,
      boleto: () => null,
      creditCard: (c) => c,
    })
  }

  get boletoRequest(): BoletoRequest | null {
    return this.state.boletoRequest
  }

  get customer(): Customer | null {
    return this.state.customer
  }

  get description(): string | null {
    return this.state.description
  }

  /** Cópia rasa — mutar o retorno não altera o estado interno do agregado. */
  get metadata(): Record<string, unknown> {
    return { ...this.state.metadata }
  }

  /** Id da assinatura-pai quando este pagamento é um ciclo recorrente (senão null). */
  get subscriptionId(): string | null {
    return this.state.subscriptionId
  }

  get createdAt(): Date {
    return this.state.createdAt
  }

  get expiresAt(): Date | null {
    return this.state.expiresAt
  }

  get paidAt(): Date | null {
    return this.state.paidAt
  }

  toSnapshot(): PaymentSnapshot {
    const card = this.state.method.match<CardData | null>({
      pix: () => null,
      boleto: () => null,
      creditCard: (c) => c,
    })

    const customer: CustomerSnapshot | null = this.state.customer
      ? {
          name: this.state.customer.name,
          email: this.state.customer.email,
          document: this.state.customer.document.value,
          phone: this.state.customer.phone,
          address: this.state.customer.address,
        }
      : null

    return {
      id: this.id,
      cycleAccess: structuredClone(this.state.cycleAccess),
      periodConfirmation: structuredClone(this.state.periodConfirmation),
      priorFailureReason: this.state.priorFailureReason,
      priorFailedAt: this.state.priorFailedAt ? new Date(this.state.priorFailedAt) : null,
      version: this.state.version,
      consumerId: this.state.consumerId,
      amountInCents: this.state.amount.amountInCents,
      currency: this.state.amount.currency,
      methodType: this.state.method.type,
      card,
      status: this.state.status,
      provider: this.state.provider,
      idempotencyKey: this.state.idempotencyKey,
      providerPaymentId: this.state.providerPaymentId,
      txid: this.state.txid,
      pixQrCode: this.state.pixQrCode,
      boleto: this.state.boleto,
      boletoRequest: this.state.boletoRequest,
      customer,
      description: this.state.description,
      metadata: { ...this.state.metadata },
      failureReason: this.state.failureReason,
      subscriptionId: this.state.subscriptionId,
      createdAt: this.state.createdAt,
      updatedAt: this.state.updatedAt,
      paidAt: this.state.paidAt,
      expiresAt: this.state.expiresAt,
    }
  }
}

function decodeCycleAccess(value: unknown): SubscriptionCycleAccess | null {
  try {
    return readSubscriptionCycleAccess(value)
  } catch {
    throw new ValidationError('Conferência do período de acesso inválida')
  }
}

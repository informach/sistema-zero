import {
  type BillingPeriod,
  readSubscriptionCycleAccess,
  type SubscriptionCycleAccess,
} from '@sistemazero/core/billing'
import {
  PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT,
  type ProviderFinancialReview,
  ProviderFinancialReviewSchema,
} from '@sistemazero/core/commerce'
import { type PlanChangeCreditInput, planChangeCredit } from '@sistemazero/core/family-plan'
import {
  type CreatedChargeObservation,
  ProviderFinancialReviewRequiredError,
} from '../ports/provider-creation-observation'
import { AggregateRoot } from '../shared/aggregate-root'
import { InvalidStateTransitionError, ValidationError } from '../shared/errors'
import {
  confirmProviderCreation,
  observeUnknownProviderCreation,
  type ProviderCreation,
  prepareProviderCreation,
  readProviderCreation,
  startProviderCreation,
} from '../shared/provider-creation'
import { type Address, Customer } from '../value-objects/customer'
import type { IdempotencyKey } from '../value-objects/idempotency-key'
import { type Currency, Money } from '../value-objects/money'
import {
  type CardData,
  PaymentMethod,
  type PaymentMethodType,
} from '../value-objects/payment-method'
import {
  type CourseCreditClaim,
  CourseCreditConflictError,
  CourseCreditInUseError,
  CourseCreditNotEligibleError,
  CourseCreditNotFoundError,
  CourseCreditSourceBusyError,
  type CourseCreditTarget,
  readCourseCreditClaim,
  readCourseCreditHistory,
  readCourseCreditTargets,
} from './course-credit-claim'
import {
  PaymentCreatedEvent,
  PaymentExpiredEvent,
  PaymentFailedEvent,
  PaymentPaidEvent,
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
  assertProviderReviewObservation,
  copyProviderFinancialMetadata,
  type ProviderFinancialReviewOwner,
  providerReviewInstant,
  readPaymentProviderFinancialReview,
} from './provider-financial-review'
import {
  type ProviderFinancialReviewLimit,
  readPaymentProviderFinancialReviewLimit,
} from './provider-financial-review-limit'
import {
  type NativeFullRefundEvidence,
  type PaymentFullRefundEvidence,
  readPaymentFullRefundEvidence,
} from './provider-full-refund-evidence'
import { readPurchaseContractReference } from './purchase-contract-reference'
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
  providerCreation?: ProviderCreation | null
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
  providerCreation: ProviderCreation | null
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

    const id = input.id ?? crypto.randomUUID()
    const now = new Date()

    const payment = new PaymentAggregate(
      id,
      {
        version: 0,
        providerCreation: null,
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
    readPaymentProviderFinancialReview(snapshot.metadata.providerFinancialReview, snapshot)
    readPaymentProviderFinancialReviewLimit(
      snapshot.metadata.providerFinancialReviewLimit,
      snapshot,
    )
    const fullRefund = readPaymentFullRefundEvidence(
      snapshot.metadata.providerFullRefundEvidence,
      snapshot,
    )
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
    const courseCredit = readCourseCreditClaim(snapshot.metadata.courseCredit)
    for (const claim of [
      ...readCourseCreditHistory(snapshot.metadata.courseCreditHistory),
      ...(courseCredit ? [courseCredit] : []),
    ])
      if (
        claim.sourcePaymentId !== snapshot.id ||
        claim.consumerId !== snapshot.consumerId ||
        claim.sourcePaidInCents !== snapshot.amountInCents.toString()
      )
        throw new ValidationError('Fonte financeira do crédito do curso foi alterada')
    const refund = readRefundOperation(snapshot.metadata.refundOperation)
    if (refund?.state === 'SUPERSEDED' && !fullRefund)
      throw new ValidationError('Operação encerrada sem a prova integral correspondente')
    if (
      refund &&
      (refund.state === 'SUCCEEDED' || refund.state === 'SUPERSEDED') !==
        (snapshot.status === 'REFUNDED')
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
        providerCreation: readProviderCreation(snapshot.providerCreation),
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
        metadata: copyProviderFinancialMetadata(snapshot.metadata),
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

  get providerCreation(): ProviderCreation | null {
    return readProviderCreation(this.state.providerCreation)
  }

  prepareProviderCreation(mode: 'SYNC' | 'ASYNC', requestHash: string): void {
    if (
      this.state.providerCreation ||
      this.state.status !== PaymentStatus.PENDING ||
      this.state.providerPaymentId
    )
      throw new ValidationError('Pagamento não permite preparar outra criação')
    this.state.providerCreation = prepareProviderCreation(mode, requestHash)
    this.touch()
  }

  startProviderCreation(executionId: string, now: Date): void {
    if (
      !this.state.providerCreation ||
      this.state.status !== PaymentStatus.PENDING ||
      this.state.providerPaymentId
    )
      throw new ValidationError('Pagamento não permite iniciar criação')
    this.state.providerCreation = startProviderCreation(
      this.state.providerCreation,
      executionId,
      now,
    )
    this.touch()
  }

  reservePixCreationReference(reference: string): void {
    if (
      this.state.method.type !== 'PIX' ||
      this.state.status !== 'PENDING' ||
      this.state.providerCreation?.state !== 'PREPARED' ||
      this.state.providerPaymentId ||
      typeof reference !== 'string' ||
      !/^[!-~]{1,128}$/.test(reference) ||
      (this.state.txid !== null && this.state.txid !== reference)
    )
      throw new ValidationError('Referência Pix não pode ser preparada ou substituída')
    this.state.txid = reference
    this.touch()
  }

  /** Retains a deterministic lookup reference for an already fenced legacy send; never authorizes another send. */
  retainPixCreationReference(reference: string, executionId: string): void {
    const creation = this.state.providerCreation
    if (
      this.state.method.type !== 'PIX' ||
      this.state.status !== 'PENDING' ||
      this.state.providerPaymentId ||
      !creation ||
      !['EXECUTING', 'UNKNOWN'].includes(creation.state) ||
      creation.executionId !== executionId ||
      typeof reference !== 'string' ||
      !/^[!-~]{1,128}$/.test(reference) ||
      (this.state.txid !== null && this.state.txid !== reference)
    )
      throw new ValidationError('Referência Pix não corresponde à execução em andamento')
    if (this.state.txid === reference) return
    this.state.txid = reference
    this.touch()
  }

  markProviderCreationUnknown(): void {
    if (!this.state.providerCreation) throw new ValidationError('Criação não registrada')
    this.state.providerCreation = observeUnknownProviderCreation(this.state.providerCreation)
    this.touch()
  }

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
    if (
      !input.providerPaymentId ||
      (this.state.providerPaymentId && this.state.providerPaymentId !== input.providerPaymentId)
    )
      throw new ValidationError('Identidade da cobrança no provedor não pode ser substituída')
    if (this.state.txid !== null && input.txid !== undefined && this.state.txid !== input.txid)
      throw new ValidationError('Referência Pix não pode ser substituída')
    if (this.state.providerCreation)
      this.state.providerCreation = confirmProviderCreation(this.state.providerCreation)
    this.state.providerPaymentId = input.providerPaymentId
    if (input.txid !== undefined) this.state.txid = input.txid
    if (input.pixQrCode !== undefined) this.state.pixQrCode = input.pixQrCode
    if (input.boleto !== undefined) this.state.boleto = input.boleto
    if (input.expiresAt !== undefined) this.state.expiresAt = input.expiresAt
    this.touch()
  }

  markPaid(paidAt?: Date): void {
    this.assertProviderFinancialSettlementAllowed(paidAt)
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
    this.assertProviderFinancialSettlementAllowed(input.paidAt)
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

  private purchaseContractEventReference() {
    const reference = readPurchaseContractReference(this.state.metadata)
    return reference ? { purchaseContract: reference } : {}
  }

  private providerFinancialReviewOwner(): ProviderFinancialReviewOwner {
    return {
      id: this.id,
      consumerId: this.state.consumerId,
      provider: this.state.provider,
      methodType: this.state.method.type,
      providerPaymentId: this.state.providerPaymentId,
      txid: this.state.txid,
      amountInCents: this.state.amount.amountInCents,
      currency: this.state.amount.currency,
    }
  }

  get providerFinancialReview(): ProviderFinancialReview | null {
    return readPaymentProviderFinancialReview(
      this.state.metadata.providerFinancialReview,
      this.providerFinancialReviewOwner(),
    )
  }

  get providerFullRefundEvidence(): PaymentFullRefundEvidence | null {
    const source = this.toSnapshot()
    return readPaymentFullRefundEvidence(source.metadata.providerFullRefundEvidence, source)
  }

  get providerFinancialReviewPending(): boolean {
    return (
      this.providerFinancialReviewLimit !== null ||
      (this.providerFinancialReview?.occurrences.some((item) => item.resolution === null) ?? false)
    )
  }

  get providerFinancialReviewLimit(): ProviderFinancialReviewLimit | null {
    return readPaymentProviderFinancialReviewLimit(
      this.state.metadata.providerFinancialReviewLimit,
      {
        ...this.providerFinancialReviewOwner(),
        version: this.version,
        metadata: this.state.metadata,
      },
    )
  }

  recordProviderFinancialReview(input: {
    observation: CreatedChargeObservation
    observedAt: Date
  }): boolean {
    const source = this.providerFinancialReviewOwner()
    assertProviderReviewObservation(source, input.observation)
    const observedAt = providerReviewInstant(input.observedAt),
      reason = input.observation.reviewReason
    if (!reason) throw new ValidationError('Observação não contém advertência financeira')
    const current = this.providerFinancialReview
    if (
      this.state.status === PaymentStatus.REFUNDED ||
      this.providerFinancialReviewLimit !== null ||
      current?.occurrences.some((item) => item.reason === reason && item.resolution === null)
    )
      return false
    if (current && current.occurrences.length >= PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT) {
      if (this.isNew) throw new ValidationError('Limite financeiro exige uma fonte já persistida')
      const limit = readPaymentProviderFinancialReviewLimit(
        {
          version: 1,
          id: crypto.randomUUID(),
          origin: 'AUTHENTICATED_PROVIDER_DETAIL',
          paymentId: this.id,
          paymentVersion: this.version,
          consumerId: this.consumerId,
          provider: this.provider,
          method: this.method.type,
          providerPaymentId: this.providerPaymentId,
          txid: this.txid,
          amountInCents: this.amount.amountInCents.toString(),
          currency: this.amount.currency,
          reason,
          observedAt,
          occurrenceLimit: PROVIDER_FINANCIAL_REVIEW_OCCURRENCE_LIMIT,
        },
        this.toSnapshot(),
      )
      this.state.metadata = { ...this.state.metadata, providerFinancialReviewLimit: limit }
      this.touch()
      return true
    }
    const candidate = current
      ? { ...current, occurrences: [...current.occurrences] }
      : {
          version: 1,
          origin: 'AUTHENTICATED_PROVIDER_DETAIL',
          paymentId: source.id,
          consumerId: source.consumerId,
          provider: source.provider,
          method: source.methodType,
          providerPaymentId: source.providerPaymentId,
          txid: source.txid,
          amountInCents: source.amountInCents.toString(),
          currency: source.currency,
          occurrences: [],
        }
    const parsed = ProviderFinancialReviewSchema.safeParse({
      ...candidate,
      occurrences: [
        ...candidate.occurrences,
        { id: crypto.randomUUID(), reason, observedAt, resolution: null },
      ],
    })
    if (!parsed.success)
      throw new ValidationError('Advertência financeira inválida ou fora do limite')
    this.state.metadata = { ...this.state.metadata, providerFinancialReview: parsed.data }
    this.touch()
    return true
  }

  /** Only the trusted reader may call this after a new GET from the current persisted version. */
  resolveManualProviderFinancialReview(input: {
    observation: CreatedChargeObservation
    expectedVersion: number
    readStartedAt: Date
    observedAt: Date
  }): boolean {
    assertProviderReviewObservation(this.providerFinancialReviewOwner(), input.observation)
    const started = providerReviewInstant(input.readStartedAt),
      observedAt = providerReviewInstant(input.observedAt)
    const paidAt = input.observation.paidAt ? providerReviewInstant(input.observation.paidAt) : null
    if (
      input.expectedVersion !== this.version ||
      input.observation.reviewReason ||
      input.observation.status !== 'PAID' ||
      !paidAt ||
      paidAt > observedAt ||
      observedAt < started ||
      input.observedAt.getTime() - input.readStartedAt.getTime() >= 15_000 ||
      (this.state.status === PaymentStatus.PAID && this.state.paidAt?.toISOString() !== paidAt)
    )
      throw new ValidationError('Resolução financeira sem leitura paga atual suficiente')
    const current = this.providerFinancialReview
    if (this.state.status === PaymentStatus.REFUNDED) return false
    if (!current) return false
    const open = current.occurrences.filter(
      (item) => item.reason === 'MANUAL_SETTLEMENT' && item.resolution === null,
    )
    if (!open.length) return false
    if (open.some((item) => started < item.observedAt))
      throw new ValidationError('Leitura paga começou antes da advertência financeira')
    const parsed = ProviderFinancialReviewSchema.safeParse({
      ...current,
      occurrences: current.occurrences.map((item) =>
        item.reason === 'MANUAL_SETTLEMENT' && item.resolution === null
          ? { ...item, resolution: { kind: 'ACTUAL_PAYMENT', observedAt, paidAt } }
          : item,
      ),
    })
    if (!parsed.success) throw new ValidationError('Resolução financeira persistida inválida')
    this.state.metadata = { ...this.state.metadata, providerFinancialReview: parsed.data }
    this.touch()
    return true
  }

  private assertProviderFinancialSettlementAllowed(paidAt?: Date): void {
    const review = this.providerFinancialReview
    const open = review?.occurrences.find((item) => item.resolution === null)
    if (open) throw new ProviderFinancialReviewRequiredError(open.reason)
    if (
      review &&
      this.state.status !== PaymentStatus.PAID &&
      review.occurrences.some(
        (item) =>
          item.resolution?.kind === 'ACTUAL_PAYMENT' &&
          item.resolution.paidAt !== paidAt?.toISOString(),
      )
    )
      throw new ValidationError('Liquidação não corresponde à resolução financeira registrada')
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
        ...this.purchaseContractEventReference(),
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
    if (this.state.cycleAccess?.kind !== 'REVIEW_REQUIRED' && this.state.cycleAccess !== null)
      throw new ValidationError('Pagamento sem revisão de período pendente')

    this.state.periodConfirmation = confirmPeriodAuthority(
      authority,
      now,
      this.state.cycleAccess?.kind === 'REVIEW_REQUIRED'
        ? this.state.cycleAccess.reason
        : 'INITIAL_CAPTURE_UNVERIFIED',
    )
    this.state.cycleAccess = access
    this.touch()
    this.addEvent(
      new PaymentSubscriptionPeriodConfirmedEvent(this.id, {
        consumerId: this.state.consumerId,
        subscriptionId: this.state.subscriptionId,
        paidAt: this.state.paidAt.toISOString(),
        cycleAccess: structuredClone(access),
        ...this.purchaseContractEventReference(),
      }),
    )
  }

  /** Internal source observation, distinct from a human administrator's confirmation. */
  confirmObservedSubscriptionPeriod(input: {
    subscriptionId: string
    provider: string
    providerPaymentId: string
    providerSubscriptionId: string
    amount: Money
    period: BillingPeriod
    observedAt: Date
    confirmedAt: Date
    observationId: string
  }): void {
    if (
      !readPurchaseContractReference(this.state.metadata) ||
      this.state.subscriptionId !== input.subscriptionId ||
      this.state.provider !== input.provider ||
      this.state.providerPaymentId !== input.providerPaymentId ||
      this.state.amount.amountInCents !== input.amount.amountInCents ||
      this.state.amount.currency !== input.amount.currency
    )
      throw new ValidationError('Observação não corresponde ao contrato financeiro do ciclo')
    this.confirmSubscriptionPeriod(input.period, input.confirmedAt, {
      authority: 'provider-observation',
      actorId: 'system:subscription-period-observer',
      requestId: input.observationId,
      providerSubscriptionId: input.providerSubscriptionId,
      sourceObservedAt: input.observedAt,
    })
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
    this.recordRefund(info)
  }

  /** One canonical transition/event, shared with independently qualified external money. */
  private recordRefund(info?: { providerRefundId?: string; refundedAt?: Date }): void {
    this.transitionTo(PaymentStatus.REFUNDED)
    if (info?.providerRefundId || info?.refundedAt) {
      this.state.metadata = {
        ...this.state.metadata,
        ...(info.refundedAt ? { refundedAt: info.refundedAt.toISOString() } : {}),
        ...(info.providerRefundId ? { providerRefundId: info.providerRefundId } : {}),
      }
    }
    this.addEvent(new PaymentRefundedEvent(this.id, { consumerId: this.state.consumerId }))
  }

  /** Trusted caller owes an authenticated read outside locks and its original CAS/commit lease. */
  confirmProviderFullRefund(input: {
    evidence: NativeFullRefundEvidence
    expectedVersion: number
    readStartedAt: Date
    observedAt: Date
    confirmedAt: Date
  }): boolean {
    if (this.status === 'REFUNDED') return false
    if (this.isNew || this.status !== 'PAID' || input.expectedVersion !== this.version)
      throw new ValidationError('A revisão da captura mudou antes da confirmação integral')
    const readStartedAt = providerReviewInstant(input.readStartedAt),
      observedAt = providerReviewInstant(input.observedAt),
      confirmedAt = providerReviewInstant(input.confirmedAt)
    const elapsed = Date.parse(confirmedAt) - Date.parse(readStartedAt)
    if (elapsed < 0 || elapsed >= 15_000 || confirmedAt < observedAt)
      throw new ValidationError('A leitura da devolução integral venceu')
    const source = this.toSnapshot()
    const capacity = this.providerFinancialReviewLimit
    if (capacity && capacity.observedAt > readStartedAt)
      throw new ValidationError('A confirmação começou antes do limite financeiro atual')
    const record = readPaymentFullRefundEvidence(
      {
        version: 1,
        paymentId: this.id,
        consumerId: this.consumerId,
        paymentVersion: this.version,
        readStartedAt,
        observedAt,
        evidence: input.evidence,
      },
      {
        ...source,
        status: PaymentStatus.REFUNDED,
        metadata: {
          ...source.metadata,
          refundedAt: input.evidence.refundedAt,
          providerRefundId: input.evidence.providerRefundId,
        },
      },
    )
    if (!record) throw new ValidationError('A prova integral está ausente')
    const current = this.providerFinancialReview
    if (
      current?.occurrences.some(
        (item) => item.resolution === null && item.observedAt > readStartedAt,
      )
    )
      throw new ValidationError('A confirmação começou antes da advertência financeira atual')
    const resolved = current
      ? ProviderFinancialReviewSchema.safeParse({
          ...current,
          occurrences: current.occurrences.map((item) =>
            item.resolution !== null
              ? item
              : {
                  ...item,
                  resolution: {
                    kind: 'FULL_REFUND',
                    observedAt,
                    refundedAt: record.evidence.refundedAt,
                    providerRefundId: record.evidence.providerRefundId,
                  },
                },
          ),
        })
      : null
    if (resolved && !resolved.success)
      throw new ValidationError('Resolução integral da revisão incoerente')
    const operation = this.refundOperation
    let completedOperation: RefundOperation | null = null
    let history: RefundOperation[] | null = null
    if (operation && ['EXECUTING', 'UNKNOWN', 'PENDING'].includes(operation.state)) {
      const ownReceipt = record.evidence.receipts
        .flatMap((receipt) => receipt.refunds)
        .find(
          (item) =>
            item.id === operation.providerRefundId &&
            item.amountInCents === operation.amountInCents &&
            item.settledAt >= operation.startedAt,
        )
      // SUPERSEDED resolves the monetary situation, without claiming the uncertain execution failed.
      completedOperation = {
        ...operation,
        state: ownReceipt ? 'SUCCEEDED' : 'SUPERSEDED',
        observedAt,
        completedAt: confirmedAt,
        providerStatus: 'DEVOLVIDO',
      }
    } else if (operation?.state === 'REJECTED') {
      // Preserve the actual failed attempt before recording that the money was returned independently.
      history = [...readRefundHistory(this.state.metadata.refundOperationHistory), operation]
      completedOperation = {
        ...operation,
        state: 'SUPERSEDED',
        observedAt,
        completedAt: confirmedAt,
        providerStatus: 'DEVOLVIDO',
      }
    }
    // All validation precedes mutation. No local refund operation or administrative actor is fabricated.
    this.state.metadata = {
      ...this.state.metadata,
      providerFullRefundEvidence: record,
      ...(resolved?.success ? { providerFinancialReview: resolved.data } : {}),
      ...(completedOperation ? { refundOperation: completedOperation } : {}),
      ...(history ? { refundOperationHistory: history } : {}),
    }
    this.recordRefund({
      providerRefundId: record.evidence.providerRefundId,
      refundedAt: new Date(record.evidence.refundedAt),
    })
    this.state.updatedAt = new Date(confirmedAt)
    return true
  }

  get refundOperation(): RefundOperation | null {
    return readRefundOperation(this.state.metadata.refundOperation)
  }

  /** Reserva integral exclusiva. Nova tentativa só após recusa comprovada, nunca UNKNOWN. */
  requestRefund(now: Date): RefundOperation | null {
    const prior = this.refundOperation
    if (prior && prior.state !== 'REJECTED') return null
    if (this.providerFinancialReviewPending)
      throw new ValidationError('A situação financeira exige conferência antes de um novo estorno')
    const credit = this.planChangeCredit
    if (credit && credit.state !== 'RELEASED') {
      if (credit.state !== 'RESERVED') throw new CreditInUseError()
      // Nenhum efeito foi autorizado: o mesmo CAS preempta a reserva e inicia refund.
      this.releaseUnstartedPlanChangeCredit(credit.changeId, credit.targetSubscriptionId, now)
    }
    const course = this.courseCredit
    if (course && course.state !== 'RELEASED') {
      // Estorno do curso invalida o crédito NÃO usado; em uso, espera a conferência do pedido.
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
    state: 'UNKNOWN' | 'PENDING' | 'REJECTED',
    providerStatus: string,
    now: Date,
  ): boolean {
    const operation = this.refundOperation
    if (
      !operation ||
      operation.executionId !== executionId ||
      operation.state === 'SUCCEEDED' ||
      operation.state === 'SUPERSEDED' ||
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
        completedAt: state === 'REJECTED' ? now.toISOString() : null,
      },
    }
    this.state.updatedAt = new Date(now)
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
      this.providerFinancialReviewPending ||
      (refund && refund.state !== 'REJECTED') ||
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
      this.status !== 'PAID' ||
      this.providerFinancialReviewPending ||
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

  get courseCredit(): CourseCreditClaim | null {
    return readCourseCreditClaim(this.state.metadata.courseCredit)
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
    const prior = this.courseCredit
    if (prior && prior.state !== 'RELEASED') {
      if (
        prior.operationId === input.operationId &&
        prior.consumerId === input.consumerId &&
        prior.orderId === input.orderId &&
        prior.familyId === input.familyId &&
        prior.buyerAccountId === input.buyerAccountId &&
        prior.amountInCents === String(input.amountCents)
      )
        return { claim: prior, created: false }
      throw new CourseCreditSourceBusyError()
    }
    const plan = this.planChangeCredit
    if (plan && plan.state !== 'RELEASED') throw new CourseCreditSourceBusyError()
    const refund = this.refundOperation
    if (
      input.consumerId !== this.consumerId ||
      this.state.status !== 'PAID' ||
      (refund && refund.state !== 'REJECTED')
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
    const claim = this.courseCredit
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
    const claim = this.courseCredit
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
    const claim = this.courseCredit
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
    return copyProviderFinancialMetadata(this.state.metadata)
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
      providerCreation: this.providerCreation,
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
      metadata: copyProviderFinancialMetadata(this.state.metadata),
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

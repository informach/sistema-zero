import { IdentityUuidSchema } from '@sistemazero/core/identity'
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
  type BillingOrigin,
  type BillingOriginIdentity,
  billingOriginIdentity,
  readBillingOrigin,
} from './billing-origin'
import {
  type CancellationContext,
  CancellationRecord,
  type CancellationRecordSnapshot,
} from './cancellation-record'
import type { FirstChargePricing } from './first-charge-pricing'
import {
  SubscriptionActivatedEvent,
  SubscriptionCanceledEvent,
  SubscriptionCancellationRecordedEvent,
  SubscriptionCancellationRequestedEvent,
  SubscriptionCardUpdatedEvent,
  SubscriptionChargePaidEvent,
  SubscriptionCreatedEvent,
  SubscriptionExpiredEvent,
} from './subscription.events'
import { canTransition, SubscriptionStatus } from './subscription.status'

/** Cartão da assinatura — apenas dados seguros (PCI): bandeira + últimos dígitos. */
export interface SubscriptionCard {
  brand: string
  last4: string
}

interface CustomerSnapshot {
  name: string
  email: string
  document: string
  phone?: string
  address?: Address
}

/** Representação serializável do agregado, usada pela camada de persistência. */
export interface SubscriptionSnapshot {
  /** Exact local child proven by the native creation response, independent of settlement. */
  initialPaymentId?: string | null
  /** Persisted with the native parent response, before the child may be materialized. */
  initialProviderPaymentId?: string | null
  providerCreation?: ProviderCreation | null
  billingOrigin?: BillingOrigin | null
  firstChargePricing?: FirstChargePricing | null
  id: string
  version: number
  consumerId: string
  status: SubscriptionStatus
  provider: string
  providerSubscriptionId: string | null
  /** Id do plano na Efí (chaveado por intervalo+repetições; reutilizável). */
  providerPlanId: string
  intervalMonths: number
  repeats: number | null
  amountInCents: bigint
  currency: Currency
  card: SubscriptionCard
  customer: CustomerSnapshot | null
  idempotencyKey: string
  cyclesCompleted: number
  /** Último charge_id contabilizado (torna `recordCharge` idempotente). */
  lastChargeId: string | null
  lastChargeAt: Date | null
  description: string | null
  metadata: Record<string, unknown>
  cancelRequestedAt: Date | null
  cancellationRecord: CancellationRecordSnapshot | null
  canceledAt: Date | null
  createdAt: Date
  updatedAt: Date
}

interface SubscriptionState {
  initialPaymentId: string | null
  initialProviderPaymentId: string | null
  providerCreation: ProviderCreation | null
  billingOrigin: BillingOrigin | null
  firstChargePricing: FirstChargePricing | null
  version: number
  consumerId: string
  status: SubscriptionStatus
  provider: string
  providerSubscriptionId: string | null
  providerPlanId: string
  intervalMonths: number
  repeats: number | null
  amount: Money
  card: SubscriptionCard
  customer: Customer | null
  idempotencyKey: string
  cyclesCompleted: number
  lastChargeId: string | null
  lastChargeAt: Date | null
  description: string | null
  metadata: Record<string, unknown>
  cancelRequestedAt: Date | null
  cancellationRecord: CancellationRecord | null
  canceledAt: Date | null
  createdAt: Date
  updatedAt: Date
}

/**
 * Raiz do agregado de **assinatura** (recorrência via cartão, API Cobranças da
 * Efí). A Efí gerencia a recorrência: nós criamos plano + assinatura uma vez e
 * ela cobra o cartão guardado a cada ciclo, notificando por token. Este agregado
 * concentra o ciclo de vida (PENDING→ACTIVE→CANCELED/EXPIRED), sincronizado a
 * partir das notificações; não agenda nem dispara cobranças.
 */
export class SubscriptionAggregate extends AggregateRoot<string> {
  private constructor(
    id: string,
    private readonly state: SubscriptionState,
    /** true = ainda não persistido (INSERT); false = carregado do banco (UPDATE). */
    private readonly _isNew: boolean,
  ) {
    super(id)
  }

  /** Cria uma assinatura no estado PENDING e registra o evento de criação. */
  static create(input: {
    id?: string
    consumerId: string
    amount: Money
    card: SubscriptionCard
    providerPlanId: string
    intervalMonths: number
    repeats?: number | null
    idempotencyKey: IdempotencyKey
    customer?: Customer
    description?: string
    metadata?: Record<string, unknown>
    firstChargeAmountInCents?: number
  }): SubscriptionAggregate {
    if (
      input.firstChargeAmountInCents !== undefined &&
      (!Number.isSafeInteger(input.firstChargeAmountInCents) ||
        input.firstChargeAmountInCents < 300 ||
        BigInt(input.firstChargeAmountInCents) >= input.amount.amountInCents)
    )
      throw new ValidationError(
        'A primeira cobrança deve ser de pelo menos R$ 3,00 e menor que a renovação',
      )
    if (!input.amount.isPositive()) {
      throw new ValidationError('Valor da assinatura deve ser positivo')
    }
    if (!input.consumerId) {
      throw new ValidationError('consumerId é obrigatório')
    }
    if (!Number.isInteger(input.intervalMonths) || input.intervalMonths < 1) {
      throw new ValidationError('Intervalo da assinatura deve ser de pelo menos 1 mês')
    }
    const repeats = input.repeats ?? null
    if (repeats !== null && (!Number.isInteger(repeats) || repeats < 1)) {
      throw new ValidationError('Número de repetições inválido')
    }

    const id = input.id ?? crypto.randomUUID()
    const now = new Date()

    const subscription = new SubscriptionAggregate(
      id,
      {
        version: 0,
        initialPaymentId: null,
        initialProviderPaymentId: null,
        providerCreation: null,
        billingOrigin: null,
        firstChargePricing:
          input.firstChargeAmountInCents === undefined
            ? null
            : {
                amountInCents: input.firstChargeAmountInCents,
                providerChargeId: null,
                renewalPriceConfirmed: false,
              },
        consumerId: input.consumerId,
        status: SubscriptionStatus.PENDING,
        provider: 'EFI',
        providerSubscriptionId: null,
        providerPlanId: input.providerPlanId,
        intervalMonths: input.intervalMonths,
        repeats,
        amount: input.amount,
        card: { brand: input.card.brand, last4: input.card.last4 },
        customer: input.customer ?? null,
        idempotencyKey: input.idempotencyKey.value,
        cyclesCompleted: 0,
        lastChargeId: null,
        lastChargeAt: null,
        description: input.description ?? null,
        // Cópia defensiva: guardar a referência do caller permitiria mutação
        // por fora da fronteira do agregado (aliasing).
        metadata: { ...(input.metadata ?? {}) },
        cancelRequestedAt: null,
        cancellationRecord: null,
        canceledAt: null,
        createdAt: now,
        updatedAt: now,
      },
      true,
    )

    subscription.addEvent(
      new SubscriptionCreatedEvent(id, {
        consumerId: input.consumerId,
        amountInCents: input.amount.amountInCents.toString(),
        currency: input.amount.currency,
        intervalMonths: input.intervalMonths,
        repeats,
        idempotencyKey: input.idempotencyKey.value,
      }),
    )

    return subscription
  }

  /**
   * Reconstrói o agregado a partir do estado persistido (sem emitir eventos).
   * Reconstituição CONFIA no estado já validado na entrada — não revalida
   * (`Customer.restore`): endurecer a validação não pode tornar uma assinatura
   * já persistida ilegível/incancelável.
   */
  static restore(snapshot: SubscriptionSnapshot): SubscriptionAggregate {
    const billingOrigin = readBillingOrigin(snapshot.billingOrigin, {
      subscriptionId: snapshot.id,
      consumerId: snapshot.consumerId,
      provider: 'EFI',
      providerSubscriptionId: snapshot.providerSubscriptionId ?? '',
      providerPlanId: snapshot.providerPlanId,
      intervalMonths: snapshot.intervalMonths,
    })
    if (
      billingOrigin &&
      (snapshot.provider !== 'EFI' ||
        (snapshot.initialProviderPaymentId != null &&
          snapshot.initialProviderPaymentId !== billingOrigin.identity.chargeId) ||
        (snapshot.firstChargePricing?.providerChargeId &&
          snapshot.firstChargePricing.providerChargeId !== billingOrigin.identity.chargeId))
    )
      throw new ValidationError('Origem do calendário diverge da assinatura')
    const amount = Money.fromCents(snapshot.amountInCents, snapshot.currency)
    const customer = snapshot.customer ? Customer.restore(snapshot.customer) : null

    return new SubscriptionAggregate(
      snapshot.id,
      {
        version: snapshot.version,
        initialPaymentId:
          snapshot.initialPaymentId == null
            ? null
            : IdentityUuidSchema.parse(snapshot.initialPaymentId),
        initialProviderPaymentId: snapshot.initialProviderPaymentId ?? null,
        providerCreation: readProviderCreation(snapshot.providerCreation),
        billingOrigin,
        firstChargePricing: snapshot.firstChargePricing ? { ...snapshot.firstChargePricing } : null,
        consumerId: snapshot.consumerId,
        status: snapshot.status,
        provider: snapshot.provider,
        providerSubscriptionId: snapshot.providerSubscriptionId,
        providerPlanId: snapshot.providerPlanId,
        intervalMonths: snapshot.intervalMonths,
        repeats: snapshot.repeats,
        amount,
        card: snapshot.card,
        customer,
        idempotencyKey: snapshot.idempotencyKey,
        cyclesCompleted: snapshot.cyclesCompleted,
        lastChargeId: snapshot.lastChargeId,
        lastChargeAt: snapshot.lastChargeAt,
        description: snapshot.description,
        metadata: { ...snapshot.metadata },
        cancelRequestedAt: snapshot.cancelRequestedAt,
        cancellationRecord: snapshot.cancellationRecord
          ? CancellationRecord.restore(snapshot.cancellationRecord)
          : null,
        canceledAt: snapshot.canceledAt,
        createdAt: snapshot.createdAt,
        updatedAt: snapshot.updatedAt,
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
      mode !== 'SYNC' ||
      this.state.providerCreation ||
      this.state.status !== SubscriptionStatus.PENDING ||
      this.state.providerSubscriptionId
    )
      throw new ValidationError('Assinatura não permite preparar outra criação')
    this.state.providerCreation = prepareProviderCreation(mode, requestHash)
    this.touch()
  }

  startProviderCreation(executionId: string, now: Date): void {
    if (
      !this.state.providerCreation ||
      this.state.status !== SubscriptionStatus.PENDING ||
      this.state.providerSubscriptionId
    )
      throw new ValidationError('Assinatura não permite iniciar criação')
    this.state.providerCreation = startProviderCreation(
      this.state.providerCreation,
      executionId,
      now,
    )
    this.touch()
  }

  markProviderCreationUnknown(): void {
    if (!this.state.providerCreation) throw new ValidationError('Criação não registrada')
    this.state.providerCreation = observeUnknownProviderCreation(this.state.providerCreation)
    this.touch()
  }

  get firstChargePricing(): FirstChargePricing | null {
    return this.state.firstChargePricing ? { ...this.state.firstChargePricing } : null
  }

  get initialPaymentId(): string | null {
    return this.state.initialPaymentId
  }

  get initialProviderPaymentId(): string | null {
    return this.state.initialProviderPaymentId
  }

  /** From the native creation response only; never from a notification, counter or later history. */
  registerInitialProviderPayment(providerPaymentId: string): boolean {
    if (
      typeof providerPaymentId !== 'string' ||
      providerPaymentId.length === 0 ||
      providerPaymentId.length > 200 ||
      !this.providerSubscriptionId ||
      (this.state.billingOrigin !== null &&
        this.state.billingOrigin.identity.chargeId !== providerPaymentId) ||
      (this.state.providerCreation?.state !== 'CONFIRMED' &&
        this.state.firstChargePricing?.providerChargeId !== providerPaymentId) ||
      (this.state.firstChargePricing?.providerChargeId != null &&
        this.state.firstChargePricing.providerChargeId !== providerPaymentId) ||
      (this.state.initialProviderPaymentId !== null &&
        this.state.initialProviderPaymentId !== providerPaymentId)
    )
      throw new ValidationError('Identidade nativa da cobrança inicial inválida')
    if (this.state.initialProviderPaymentId === providerPaymentId) return false
    this.state.initialProviderPaymentId = providerPaymentId
    this.touch()
    return true
  }

  /** The repository additionally checks this child's immutable owner/native identity under the source fence. */
  bindInitialPayment(paymentId: string): boolean {
    const identity = IdentityUuidSchema.safeParse(paymentId)
    if (
      !identity.success ||
      !this.providerSubscriptionId ||
      !this.initialProviderPaymentId ||
      (this.state.providerCreation?.state !== 'CONFIRMED' &&
        this.state.firstChargePricing?.providerChargeId !== this.initialProviderPaymentId) ||
      (this.state.initialPaymentId !== null && this.state.initialPaymentId !== identity.data)
    )
      throw new ValidationError('A cobrança inicial não corresponde à criação confirmada')
    if (this.state.initialPaymentId === identity.data) return false
    this.state.initialPaymentId = identity.data
    this.touch()
    return true
  }

  get billingOrigin(): BillingOrigin | null {
    return structuredClone(this.state.billingOrigin)
  }

  registerBillingOrigin(identity: BillingOriginIdentity): void {
    if (!this.state.providerSubscriptionId || this.state.provider !== 'EFI')
      throw new ValidationError('A assinatura ainda não tem identidade do provedor')
    const origin = billingOriginIdentity(
      {
        subscriptionId: this.id,
        consumerId: this.consumerId,
        provider: 'EFI',
        providerSubscriptionId: this.state.providerSubscriptionId,
        providerPlanId: this.state.providerPlanId,
        intervalMonths: this.intervalMonths,
      },
      identity,
    )
    if (
      (this.state.initialProviderPaymentId !== null &&
        this.state.initialProviderPaymentId !== origin.identity.chargeId) ||
      (this.state.firstChargePricing?.providerChargeId &&
        this.state.firstChargePricing.providerChargeId !== origin.identity.chargeId)
    )
      throw new ValidationError('Identidades da primeira cobrança divergem')
    const prior = this.state.billingOrigin
    if (prior) {
      if (prior.identity.chargeId !== origin.identity.chargeId)
        throw new ValidationError('A primeira cobrança já foi identificada')
      return
    }
    this.state.billingOrigin = origin
    this.touch()
  }

  confirmBillingCalendar(origin: BillingOrigin): void {
    const prior = this.state.billingOrigin
    if (!prior || !origin.calendar)
      throw new ValidationError('Origem da primeira cobrança ainda não confirmada')
    const checked = readBillingOrigin(origin, prior)
    if (!checked || JSON.stringify(checked.identity) !== JSON.stringify(prior.identity))
      throw new ValidationError('A identidade da origem não pode ser substituída')
    if (prior.calendar) {
      if (
        prior.calendar.firstChargeCreatedAt !== checked.calendar?.firstChargeCreatedAt ||
        prior.calendar.anchorDay !== checked.calendar?.anchorDay ||
        prior.calendar.policy !== checked.calendar?.policy
      )
        throw new ValidationError('O calendário original não pode ser substituído')
      return
    }
    this.state.billingOrigin = checked
    this.touch()
  }

  registerFirstCharge(chargeId: string): void {
    const pricing = this.state.firstChargePricing
    if (
      !pricing ||
      !chargeId ||
      (this.initialProviderPaymentId !== null && this.initialProviderPaymentId !== chargeId) ||
      (this.state.billingOrigin && this.state.billingOrigin.identity.chargeId !== chargeId) ||
      (pricing.providerChargeId && pricing.providerChargeId !== chargeId)
    )
      throw new ValidationError('Identidade da primeira cobrança inválida')
    pricing.providerChargeId = chargeId
    this.touch()
  }

  confirmRenewalPrice(): void {
    if (!this.state.firstChargePricing?.providerChargeId)
      throw new ValidationError('Primeira cobrança ainda não identificada')
    this.state.firstChargePricing.renewalPriceConfirmed = true
    this.touch()
  }

  chargeAmount(chargeId: string): Money {
    const first = this.state.firstChargePricing
    return first?.providerChargeId === chargeId
      ? Money.fromCents(first.amountInCents, this.amount.currency)
      : this.amount
  }

  /** Enriquecimento após a Efí criar a assinatura (id externo). Não muda o status. */
  registerProviderSubscription(providerSubscriptionId: string): void {
    if (
      !providerSubscriptionId ||
      providerSubscriptionId.length > 200 ||
      (this.state.providerSubscriptionId &&
        this.state.providerSubscriptionId !== providerSubscriptionId)
    )
      throw new ValidationError('Identidade da assinatura do provedor inválida ou já vinculada')
    if (this.state.status !== SubscriptionStatus.PENDING) {
      throw new InvalidStateTransitionError(
        `Não é possível anexar a assinatura do provedor a uma assinatura ${this.state.status}`,
      )
    }
    if (
      !providerSubscriptionId ||
      (this.state.providerSubscriptionId &&
        this.state.providerSubscriptionId !== providerSubscriptionId)
    )
      throw new ValidationError('Identidade da assinatura no provedor não pode ser substituída')
    if (this.state.providerCreation)
      this.state.providerCreation = confirmProviderCreation(this.state.providerCreation)
    this.state.providerSubscriptionId = providerSubscriptionId
    this.touch()
  }

  /** Ativa a assinatura (1ª cobrança paga / status ativo na Efí). Idempotente. */
  activate(): void {
    if (this.state.status === SubscriptionStatus.ACTIVE) return
    this.transitionTo(SubscriptionStatus.ACTIVE)
    this.addEvent(
      new SubscriptionActivatedEvent(this.id, {
        consumerId: this.state.consumerId,
        providerSubscriptionId: this.state.providerSubscriptionId,
      }),
    )
  }

  /**
   * Contabiliza um ciclo cobrado. **Idempotente apenas contra o ÚLTIMO
   * `chargeId`** (`lastChargeId`): cobre o caso comum (criação + notificação do
   * MESMO ciclo em sequência) mas NÃO uma reentrega fora de ordem (charge-1,
   * charge-2, charge-1 de novo — recontaria). A dedupe FORTE é responsabilidade
   * do `WebhookInbox` (chave `(chargeId, status)` em `webhook_events`), que corta
   * a reentrega ANTES de chegar aqui — dentro da janela de `RETENTION_DAYS`.
   * Ao atingir o nº de repetições, expira automaticamente.
   */
  recordCharge(chargeId: string, paidAt?: Date): void {
    if (this.state.lastChargeId === chargeId) return
    const chargePaidAt = paidAt && !Number.isNaN(paidAt.getTime()) ? paidAt : new Date()
    this.state.lastChargeId = chargeId
    this.state.cyclesCompleted += 1
    if (!this.state.lastChargeAt || chargePaidAt > this.state.lastChargeAt) {
      this.state.lastChargeAt = chargePaidAt
    }
    this.touch()
    this.addEvent(
      new SubscriptionChargePaidEvent(this.id, {
        consumerId: this.state.consumerId,
        chargeId,
        cyclesCompleted: this.state.cyclesCompleted,
        // O evento descreve ESTE ciclo; o estado acima preserva separadamente a
        // data máxima conhecida para métricas e ordenação da assinatura.
        paidAt: chargePaidAt.toISOString(),
      }),
    )
    if (
      this.state.repeats !== null &&
      this.state.cyclesCompleted >= this.state.repeats &&
      this.state.status !== 'CANCELED' &&
      this.state.status !== 'EXPIRED'
    ) {
      this.expire('SCHEDULE_COMPLETED')
    }
  }

  /** Pedido durável: impede novas autorizações de débito antes da confirmação externa. */
  requestCancellation(context: CancellationContext, now = new Date()): boolean {
    if (this.state.status === 'CANCELED' || this.state.status === 'EXPIRED') return false
    const previous = this.state.cancellationRecord?.toSnapshot()
    if (
      this.state.cancelRequestedAt &&
      previous &&
      !previous.withdrawnAt &&
      !(previous.origin === 'NONPAYMENT' && context.origin !== 'NONPAYMENT')
    )
      return false
    this.state.cancellationRecord = CancellationRecord.request(context, now, previous?.id ?? null)
    this.state.cancelRequestedAt ??= new Date(now)
    this.touch()
    this.recordCancellationEvidence()
    this.addEvent(
      new SubscriptionCancellationRequestedEvent(this.id, { consumerId: this.state.consumerId }),
    )
    return true
  }

  /** A paid renewal can withdraw only its own automatic request, never a person's request. */
  withdrawNonpaymentCancellation(
    caseId: string,
    reason: 'RECOVERED' | 'OPERATOR_REVIEW',
    now: Date,
  ): boolean {
    const record = this.state.cancellationRecord?.toSnapshot()
    if (
      record?.origin !== 'NONPAYMENT' ||
      record.recoveryCaseId !== caseId ||
      record.withdrawnAt ||
      record.confirmedAt
    )
      return false
    this.state.cancellationRecord = this.state.cancellationRecord!.withdraw(reason, now)
    this.state.cancelRequestedAt = null
    this.touch()
    this.recordCancellationEvidence()
    return true
  }

  private recordCancellationEvidence() {
    const record = this.state.cancellationRecord
    if (record)
      this.addEvent(
        new SubscriptionCancellationRecordedEvent(
          this.id,
          this.state.consumerId,
          record.toSnapshot(),
        ),
      )
  }

  /** Só após a Efí confirmar a troca; mantém plano, preço, ciclos e período. */
  updateCard(card: SubscriptionCard): void {
    if (this.state.status !== 'ACTIVE' || this.state.cancelRequestedAt) {
      throw new InvalidStateTransitionError('Assinatura não aceita atualização de cartão')
    }
    if (!card.brand || !/^\d{4}$/.test(card.last4)) throw new ValidationError('Cartão inválido')
    this.state.card = { brand: card.brand, last4: card.last4 }
    this.touch()
    this.addEvent(new SubscriptionCardUpdatedEvent(this.id, { consumerId: this.state.consumerId }))
  }

  /** Somente rascunho local: sem assinatura externa nem débito. O chamador comprova que a geração da fonte nunca executou. */
  closeBeforeProviderCreation(now = new Date()): boolean {
    if (
      this.state.status !== 'PENDING' ||
      this.state.providerSubscriptionId !== null ||
      this.state.firstChargePricing?.providerChargeId ||
      this.state.cyclesCompleted !== 0
    )
      return false
    this.requestCancellation({ origin: 'CONSUMER', actorId: 'system:plan-change-not-created' }, now)
    this.cancel(now)
    return true
  }

  /** Cancela a assinatura. Idempotente (cancelar uma já cancelada é no-op). */
  cancel(now = new Date()): void {
    if (this.state.status === SubscriptionStatus.CANCELED) return
    const prior = this.state.cancellationRecord
    const record =
      prior && !prior.toSnapshot().withdrawnAt
        ? prior.confirm('CANCELED', now)
        : CancellationRecord.observed('EXTERNAL', 'CANCELED', now)
    this.transitionTo(SubscriptionStatus.CANCELED)
    this.state.canceledAt = new Date(now)
    this.state.cancellationRecord = record
    this.recordCancellationEvidence()
    this.addEvent(
      new SubscriptionCanceledEvent(this.id, {
        consumerId: this.state.consumerId,
        cancellationOrigin: record.origin,
      }),
    )
  }

  /** Expira a assinatura (fim das repetições ou sinal de expiração da Efí). */
  expire(origin: 'EXTERNAL' | 'SCHEDULE_COMPLETED' = 'EXTERNAL', now = new Date()): void {
    if (this.state.status === SubscriptionStatus.EXPIRED) return
    const prior = this.state.cancellationRecord
    const record =
      prior && !prior.toSnapshot().withdrawnAt
        ? prior.confirm('EXPIRED', now)
        : CancellationRecord.observed(origin, 'EXPIRED', now)
    this.transitionTo(SubscriptionStatus.EXPIRED)
    this.state.cancellationRecord = record
    this.recordCancellationEvidence()
    this.addEvent(new SubscriptionExpiredEvent(this.id, { consumerId: this.state.consumerId }))
  }

  private transitionTo(target: SubscriptionStatus): void {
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

  get version(): number {
    return this.state.version
  }

  get isNew(): boolean {
    return this._isNew
  }

  get consumerId(): string {
    return this.state.consumerId
  }

  get status(): SubscriptionStatus {
    return this.state.status
  }

  get provider(): string {
    return this.state.provider
  }

  get providerSubscriptionId(): string | null {
    return this.state.providerSubscriptionId
  }

  get providerPlanId(): string {
    return this.state.providerPlanId
  }

  get intervalMonths(): number {
    return this.state.intervalMonths
  }

  get repeats(): number | null {
    return this.state.repeats
  }

  get amount(): Money {
    return this.state.amount
  }

  get card(): SubscriptionCard {
    return this.state.card
  }

  get customer(): Customer | null {
    return this.state.customer
  }

  get idempotencyKey(): string {
    return this.state.idempotencyKey
  }

  get cyclesCompleted(): number {
    return this.state.cyclesCompleted
  }

  get lastChargeAt(): Date | null {
    return this.state.lastChargeAt
  }

  get description(): string | null {
    return this.state.description
  }

  /** Cópia rasa — mutar o retorno não altera o estado interno do agregado. */
  get metadata(): Record<string, unknown> {
    return { ...this.state.metadata }
  }

  get canceledAt(): Date | null {
    return this.state.canceledAt
  }

  get cancelRequestedAt(): Date | null {
    return this.state.cancelRequestedAt
  }

  get cancellationRecord(): CancellationRecordSnapshot | null {
    return this.state.cancellationRecord?.toSnapshot() ?? null
  }

  get createdAt(): Date {
    return this.state.createdAt
  }

  toSnapshot(): SubscriptionSnapshot {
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
      initialPaymentId: this.initialPaymentId,
      initialProviderPaymentId: this.initialProviderPaymentId,
      id: this.id,
      billingOrigin: this.billingOrigin,
      firstChargePricing: this.firstChargePricing,
      version: this.state.version,
      consumerId: this.state.consumerId,
      status: this.state.status,
      provider: this.state.provider,
      providerSubscriptionId: this.state.providerSubscriptionId,
      providerPlanId: this.state.providerPlanId,
      intervalMonths: this.state.intervalMonths,
      repeats: this.state.repeats,
      amountInCents: this.state.amount.amountInCents,
      currency: this.state.amount.currency,
      card: this.state.card,
      customer,
      idempotencyKey: this.state.idempotencyKey,
      cyclesCompleted: this.state.cyclesCompleted,
      lastChargeId: this.state.lastChargeId,
      lastChargeAt: this.state.lastChargeAt,
      description: this.state.description,
      metadata: { ...this.state.metadata },
      cancelRequestedAt: this.state.cancelRequestedAt,
      cancellationRecord: this.state.cancellationRecord?.toSnapshot() ?? null,
      canceledAt: this.state.canceledAt,
      createdAt: this.state.createdAt,
      updatedAt: this.state.updatedAt,
    }
  }
}

import type { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import {
  ProviderCreationEvidenceError,
  type ProviderCreationReader,
} from '../../domain/ports/provider-creation-observation'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import type { ProviderCreation } from '../../domain/shared/provider-creation'
import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'

export type CreationRecoveryReason =
  | 'SOURCE_MISSING'
  | 'CREATION_NOT_STARTED'
  | 'SOURCE_CHANGED'
  | 'PROVIDER_MISMATCH'
  | 'SOURCE_READ_EXPIRED'
  | 'PROVIDER_EVIDENCE_INVALID'
export type CreationRecoveryResult =
  | { kind: 'BOUND' | 'ALREADY_BOUND'; sourceId: string }
  | { kind: 'REVIEW'; reason: CreationRecoveryReason }
type ChargeInput =
  | { kind: 'PIX'; txid: string; paymentId?: string }
  | { kind: 'COBRANCAS'; chargeId: string; localReference: string }
const localId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const review = (reason: CreationRecoveryReason): CreationRecoveryResult => ({
  kind: 'REVIEW',
  reason,
})

/** Binds identity from provider reads only. This service cannot create charges or declare payment. */
export class RecoverProviderCreationService {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly subscriptions: SubscriptionRepository,
    private readonly provider: ProviderCreationReader,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** An authenticated notification supplies only the external ID. A missing token reference is never guessed. */
  async recoverNotifiedCharge(
    chargeId: string,
    expectedLocalReference?: string,
  ): Promise<CreationRecoveryResult> {
    const attached = await this.payments.findByProviderPaymentId(this.provider.provider, chargeId)
    if (attached) return { kind: 'ALREADY_BOUND', sourceId: attached.id }
    const proof = await this.provider.observeInvoiceCharge(chargeId).catch((error) => {
      if (error instanceof ProviderCreationEvidenceError) return null
      throw error
    })
    if (!proof) return review('PROVIDER_EVIDENCE_INVALID')
    if (proof.providerPaymentId !== chargeId || proof.method === 'PIX')
      return review('PROVIDER_MISMATCH')
    if (!proof.localReference || !localId.test(proof.localReference))
      return review('SOURCE_MISSING')
    if (expectedLocalReference !== undefined && proof.localReference !== expectedLocalReference)
      return review('PROVIDER_MISMATCH')
    // The first GET discovers a candidate only. Association performs its own fresh GET and all source checks.
    return this.recoverCharge({ kind: 'COBRANCAS', chargeId, localReference: proof.localReference })
  }

  async recoverNotifiedSubscription(
    providerSubscriptionId: string,
    expectedLocalReference?: string,
  ): Promise<CreationRecoveryResult> {
    const attached = await this.subscriptions.findByProviderSubscriptionId(
      this.provider.provider,
      providerSubscriptionId,
    )
    if (attached) return { kind: 'ALREADY_BOUND', sourceId: attached.id }
    const proof = await this.provider
      .observeCreatedSubscription(providerSubscriptionId)
      .catch((error) => {
        if (error instanceof ProviderCreationEvidenceError) return null
        throw error
      })
    if (!proof) return review('PROVIDER_EVIDENCE_INVALID')
    if (proof.providerSubscriptionId !== providerSubscriptionId) return review('PROVIDER_MISMATCH')
    if (!proof.localReference || !localId.test(proof.localReference))
      return review('SOURCE_MISSING')
    if (expectedLocalReference !== undefined && proof.localReference !== expectedLocalReference)
      return review('PROVIDER_MISMATCH')
    return this.recoverSubscription({
      providerSubscriptionId,
      localReference: proof.localReference,
    })
  }

  async recoverCharge(input: ChargeInput): Promise<CreationRecoveryResult> {
    if (input.kind === 'PIX' && input.paymentId !== undefined && !localId.test(input.paymentId))
      return review('SOURCE_MISSING')
    const reference = input.kind === 'PIX' ? input.txid : input.chargeId
    let original =
      input.kind === 'PIX'
        ? input.paymentId && localId.test(input.paymentId)
          ? await this.payments.findById(input.paymentId)
          : await this.payments.findByTxid(input.txid)
        : localId.test(input.localReference)
          ? await this.payments.findById(input.localReference)
          : null
    if (!original || original.subscriptionId || original.provider !== this.provider.provider)
      return review('SOURCE_MISSING')
    if ((input.kind === 'PIX') !== (original.method.type === 'PIX'))
      return review('PROVIDER_MISMATCH')
    const attached = await this.payments.findByProviderPaymentId(this.provider.provider, reference)
    if (attached && attached.id !== original.id) return review('PROVIDER_MISMATCH')
    if (
      input.kind === 'PIX' &&
      (input.txid !== this.provider.pixCreationReference(original.id) ||
        (original.txid !== null && original.txid !== input.txid))
    )
      return review('PROVIDER_MISMATCH')
    if (original.providerPaymentId)
      return original.providerPaymentId === reference
        ? { kind: 'ALREADY_BOUND', sourceId: original.id }
        : review('PROVIDER_MISMATCH')
    if (!canBind(original.providerCreation) || original.status !== 'PENDING')
      return review('CREATION_NOT_STARTED')
    if (input.kind === 'PIX' && original.txid === null) {
      original.retainPixCreationReference(input.txid, original.providerCreation!.executionId!)
      await this.payments.save(original)
      const retained = await this.payments.findById(original.id)
      if (
        !retained ||
        !samePayment(original, retained) ||
        !canBind(retained.providerCreation) ||
        retained.status !== 'PENDING' ||
        retained.providerPaymentId
      )
        return review('SOURCE_CHANGED')
      original = retained
    }
    const started = this.clock().getTime()
    if (!Number.isFinite(started)) return review('SOURCE_READ_EXPIRED')
    const proof = await this.provider
      .observeCreatedCharge({ method: original.method.type, id: reference })
      .catch((error) => {
        if (error instanceof ProviderCreationEvidenceError) return null
        throw error
      })
    if (!proof) return review('PROVIDER_EVIDENCE_INVALID')
    if (!freshRead(started, this.clock())) return review('SOURCE_READ_EXPIRED')
    if (
      proof.providerPaymentId !== reference ||
      proof.method !== original.method.type ||
      proof.currency !== original.amount.currency ||
      proof.amountInCents !== original.amount.amountInCents ||
      proof.localReference !== (input.kind === 'PIX' ? original.txid : original.id)
    )
      return review('PROVIDER_MISMATCH')
    const current = await this.payments.findById(original.id)
    if (!current || !samePayment(original, current)) return review('SOURCE_CHANGED')
    if (current.providerPaymentId)
      return current.providerPaymentId === reference
        ? { kind: 'ALREADY_BOUND', sourceId: current.id }
        : review('PROVIDER_MISMATCH')
    if (!canBind(current.providerCreation) || current.status !== 'PENDING')
      return review('SOURCE_CHANGED')
    current.registerProviderCharge({
      providerPaymentId: reference,
      ...(input.kind === 'PIX' ? { txid: reference } : {}),
      ...(proof.method === 'PIX' ? { pixQrCode: proof.pixQrCode } : {}),
      ...(proof.method === 'BOLETO' ? { boleto: proof.boleto } : {}),
      expiresAt: proof.expiresAt,
    })
    try {
      await this.payments.save(current)
    } catch (error) {
      const winner = await this.payments.findById(original.id)
      if (winner && samePayment(original, winner) && winner.providerPaymentId === reference)
        return { kind: 'ALREADY_BOUND', sourceId: winner.id }
      const attached = await this.payments.findByProviderPaymentId(
        this.provider.provider,
        reference,
      )
      if (attached && attached.id !== original.id) return review('PROVIDER_MISMATCH')
      throw error
    }
    return { kind: 'BOUND', sourceId: current.id }
  }

  async recoverSubscription(input: {
    providerSubscriptionId: string
    localReference: string
  }): Promise<CreationRecoveryResult> {
    const original = localId.test(input.localReference)
      ? await this.subscriptions.findById(input.localReference)
      : null
    if (!original || original.provider !== this.provider.provider) return review('SOURCE_MISSING')
    const attached = await this.subscriptions.findByProviderSubscriptionId(
      this.provider.provider,
      input.providerSubscriptionId,
    )
    if (attached && attached.id !== original.id) return review('PROVIDER_MISMATCH')
    if (original.providerSubscriptionId)
      return original.providerSubscriptionId === input.providerSubscriptionId
        ? { kind: 'ALREADY_BOUND', sourceId: original.id }
        : review('PROVIDER_MISMATCH')
    if (!canBind(original.providerCreation) || original.status !== 'PENDING')
      return review('CREATION_NOT_STARTED')
    const started = this.clock().getTime()
    if (!Number.isFinite(started)) return review('SOURCE_READ_EXPIRED')
    const proof = await this.provider
      .observeCreatedSubscription(input.providerSubscriptionId)
      .catch((error) => {
        if (error instanceof ProviderCreationEvidenceError) return null
        throw error
      })
    if (!proof) return review('PROVIDER_EVIDENCE_INVALID')
    if (!freshRead(started, this.clock())) return review('SOURCE_READ_EXPIRED')
    if (
      proof.providerSubscriptionId !== input.providerSubscriptionId ||
      proof.localReference !== original.id ||
      proof.method !== 'CREDIT_CARD' ||
      proof.currency !== original.amount.currency ||
      proof.amountInCents !== original.amount.amountInCents ||
      proof.planId !== original.providerPlanId ||
      proof.intervalMonths !== original.intervalMonths ||
      proof.repeats !== original.repeats
    )
      return review('PROVIDER_MISMATCH')
    const current = await this.subscriptions.findById(original.id)
    if (!current || !sameSubscription(original, current)) return review('SOURCE_CHANGED')
    if (current.providerSubscriptionId)
      return current.providerSubscriptionId === input.providerSubscriptionId
        ? { kind: 'ALREADY_BOUND', sourceId: current.id }
        : review('PROVIDER_MISMATCH')
    if (!canBind(current.providerCreation) || current.status !== 'PENDING')
      return review('SOURCE_CHANGED')
    current.registerProviderSubscription(input.providerSubscriptionId)
    try {
      await this.subscriptions.save(current)
    } catch (error) {
      const winner = await this.subscriptions.findById(original.id)
      if (
        winner &&
        sameSubscription(original, winner) &&
        winner.providerSubscriptionId === input.providerSubscriptionId
      )
        return { kind: 'ALREADY_BOUND', sourceId: winner.id }
      const attached = await this.subscriptions.findByProviderSubscriptionId(
        this.provider.provider,
        input.providerSubscriptionId,
      )
      if (attached && attached.id !== original.id) return review('PROVIDER_MISMATCH')
      throw error
    }
    return { kind: 'BOUND', sourceId: current.id }
  }
}

function canBind(value: ProviderCreation | null): boolean {
  return value?.state === 'EXECUTING' || value?.state === 'UNKNOWN'
}
function freshRead(started: number, now: Date): boolean {
  const elapsed = now.getTime() - started
  return Number.isFinite(started) && Number.isFinite(elapsed) && elapsed >= 0 && elapsed < 15_000
}
function sameExecution(a: ProviderCreation | null, b: ProviderCreation | null): boolean {
  return (
    !!a &&
    !!b &&
    a.mode === b.mode &&
    a.requestHash === b.requestHash &&
    a.executionId === b.executionId &&
    a.startedAt === b.startedAt
  )
}
function samePayment(a: PaymentAggregate, b: PaymentAggregate): boolean {
  return (
    a.id === b.id &&
    a.consumerId === b.consumerId &&
    a.provider === b.provider &&
    a.idempotencyKey === b.idempotencyKey &&
    a.amount.amountInCents === b.amount.amountInCents &&
    a.amount.currency === b.amount.currency &&
    a.method.type === b.method.type &&
    a.txid === b.txid &&
    a.subscriptionId === b.subscriptionId &&
    sameExecution(a.providerCreation, b.providerCreation)
  )
}
function sameSubscription(a: SubscriptionAggregate, b: SubscriptionAggregate): boolean {
  return (
    a.id === b.id &&
    a.consumerId === b.consumerId &&
    a.provider === b.provider &&
    a.idempotencyKey === b.idempotencyKey &&
    a.amount.amountInCents === b.amount.amountInCents &&
    a.amount.currency === b.amount.currency &&
    a.providerPlanId === b.providerPlanId &&
    a.intervalMonths === b.intervalMonths &&
    a.repeats === b.repeats &&
    sameExecution(a.providerCreation, b.providerCreation)
  )
}

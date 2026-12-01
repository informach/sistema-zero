import type { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import {
  CreditSourceBusyError,
  type PlanChangeCreditClaim,
  readPlanChangeCreditHistory,
} from '../../domain/payment/plan-change-credit'
import type { PaymentGateway } from '../../domain/ports/payment-gateway.port'
import type {
  PaymentProviderRead,
  PaymentRepository,
} from '../../domain/ports/payment-repository.port'
import {
  ProviderFinancialReviewRequiredError,
  ProviderObservationExpiredError,
} from '../../domain/ports/provider-creation-observation'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'
import { ConcurrencyConflictError } from '../../infrastructure/persistence/drizzle/concurrency.error'
import { readPaymentSettlement } from '../settlement/read-payment-settlement'
import type { CreateSubscriptionCommand } from './create-subscription.command'

/** Cerca local à captura: nenhum RPC financeiro novo entre Funnel e Payments. */
export class PlanChangeCreditService {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly subscriptions: SubscriptionRepository,
    private readonly gateway: PaymentGateway,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async reserve(command: CreateSubscriptionCommand): Promise<PlanChangeCreditClaim | null> {
    const input = command.planChangeCredit
    if (!input) {
      if (
        command.consumerId === 'funnel' &&
        command.metadata?.planChangeId &&
        command.firstChargeAmountInCents !== undefined
      )
        throw new ValidationError('Troca com crédito exige captura de origem')
      return null
    }
    if (
      command.consumerId !== 'funnel' ||
      command.metadata?.accountUserId !== input.accountId ||
      command.metadata?.leadId !== input.targetLeadId ||
      command.metadata?.planChangeId !== input.changeId ||
      command.firstChargeAmountInCents !== command.amountInCents - input.creditCents ||
      !command.customer
    )
      throw new ValidationError('Crédito não corresponde à conta, destino ou primeira cobrança')
    for (let attempt = 0; attempt < 3; attempt++) {
      const source = await this.payments.findById(input.sourcePaymentId)
      if (!source) throw new CreditSourceBusyError()
      const result = source.reservePlanChangeCredit(
        {
          ...input,
          consumerId: command.consumerId,
          targetIdempotencyKey: command.idempotencyKey,
          targetRequestHash: command.requestHash,
        },
        this.clock(),
      )
      if (!result.created) return result.claim
      try {
        await this.payments.save(source)
        return result.claim
      } catch (error) {
        if (!(error instanceof ConcurrencyConflictError)) throw error
      }
    }
    throw new CreditSourceBusyError()
  }

  async start(claim: PlanChangeCreditClaim): Promise<PlanChangeCreditClaim | null> {
    const source = await this.payments.findById(claim.sourcePaymentId)
    if (!source) throw new CreditSourceBusyError()
    const started = source.startPlanChangeCredit(
      claim.changeId,
      claim.targetSubscriptionId,
      this.clock(),
    )
    if (!started) return null
    try {
      await this.payments.save(source)
      return started
    } catch (error) {
      if (error instanceof ConcurrencyConflictError) return null
      throw error
    }
  }

  /** Outro executor do comando congelado significa resultado financeiro incerto, nunca not_started. */
  async hasCommandExecution(claim: PlanChangeCreditClaim): Promise<boolean> {
    const source = await this.payments.findById(claim.sourcePaymentId)
    const current = source?.planChangeCredit
    return (
      !!current &&
      current.changeId === claim.changeId &&
      current.accountId === claim.accountId &&
      current.targetLeadId === claim.targetLeadId &&
      current.targetIdempotencyKey === claim.targetIdempotencyKey &&
      current.targetRequestHash === claim.targetRequestHash &&
      ['EXECUTING', 'UNKNOWN', 'APPLIED'].includes(current.state)
    )
  }

  async assertExecuting(claim: PlanChangeCreditClaim): Promise<void> {
    const source = await this.payments.findById(claim.sourcePaymentId)
    const current = source?.planChangeCredit
    const now = this.clock().getTime()
    if (
      !current ||
      source?.status !== 'PAID' ||
      source.providerFinancialReviewPending ||
      (source.refundOperation !== null && source.refundOperation.state !== 'REJECTED') ||
      current.changeId !== claim.changeId ||
      current.executionId !== claim.executionId ||
      current.targetSubscriptionId !== claim.targetSubscriptionId ||
      current.state !== 'EXECUTING' ||
      !current.startedAt ||
      now < Date.parse(current.startedAt) ||
      now - Date.parse(current.startedAt) >= 120_000
    )
      throw new CreditSourceBusyError()
  }

  async observe(
    claim: PlanChangeCreditClaim,
    paid: boolean,
    paymentId: string | null,
  ): Promise<void> {
    const source = await this.payments.findById(claim.sourcePaymentId)
    if (
      source?.observePlanChangeCredit(
        claim.changeId,
        claim.targetSubscriptionId,
        claim.executionId,
        paid ? 'APPLIED' : 'UNKNOWN',
        paymentId,
        this.clock(),
      )
    )
      await this.payments.save(source)
  }

  async releaseUnstarted(claim: PlanChangeCreditClaim): Promise<void> {
    const source = await this.payments.findById(claim.sourcePaymentId)
    if (
      source?.releaseUnstartedPlanChangeCredit(
        claim.changeId,
        claim.targetSubscriptionId,
        this.clock(),
      )
    )
      await this.payments.save(source)
  }

  async closeUnstartedTarget(claim: PlanChangeCreditClaim): Promise<void> {
    const target = await this.subscriptions.findById(claim.targetSubscriptionId)
    if (target && target.metadata.planChangeCreditSource === claim.sourcePaymentId)
      await this.closeUnstartedDraft(target)
  }

  /** O worker existente também retoma o fechamento após interrupção entre preempção e limpeza local. */
  async closeUnstartedDraft(target: SubscriptionAggregate): Promise<boolean> {
    if (
      target.status !== 'PENDING' ||
      target.providerSubscriptionId ||
      target.firstChargePricing?.providerChargeId ||
      target.cyclesCompleted !== 0
    )
      return false
    const sourceId = target.metadata.planChangeCreditSource
    if (typeof sourceId !== 'string') return false
    const source = await this.payments.findById(sourceId)
    if (!source) return false
    const current = source.planChangeCredit
    const proof = [
      ...readPlanChangeCreditHistory(source.metadata.planChangeCreditHistory),
      ...(current ? [current] : []),
    ].find(
      (claim) =>
        claim.sourcePaymentId === source.id &&
        claim.consumerId === target.consumerId &&
        claim.targetSubscriptionId === target.id &&
        claim.changeId === target.metadata.planChangeId &&
        claim.accountId === target.metadata.accountUserId &&
        claim.targetLeadId === target.metadata.leadId &&
        claim.targetIdempotencyKey === target.idempotencyKey &&
        claim.state === 'RELEASED' &&
        claim.releaseReason === 'BEFORE_TARGET_EXECUTION' &&
        claim.executionId === null,
    )
    if (!proof || !target.closeBeforeProviderCreation(this.clock())) return false
    await this.subscriptions.save(target)
    return true
  }

  /** The returned dependency/read fence must accompany the SAME source save and refund reservation. */
  async releaseIfReverted(source: PaymentAggregate): Promise<PaymentProviderRead | false> {
    const claim = source.planChangeCredit
    if (!claim || claim.state === 'RELEASED' || claim.state === 'RESERVED') return false
    const target = await this.subscriptions.findById(claim.targetSubscriptionId)
    if (
      !target ||
      target.consumerId !== claim.consumerId ||
      target.idempotencyKey !== claim.targetIdempotencyKey ||
      target.metadata.accountUserId !== claim.accountId ||
      target.metadata.leadId !== claim.targetLeadId ||
      target.metadata.planChangeId !== claim.changeId ||
      !['CANCELED', 'EXPIRED'].includes(target.status) ||
      target.metadata.planChangeCreditSource !== source.id ||
      !target.providerSubscriptionId ||
      !target.firstChargePricing?.providerChargeId
    )
      return false
    const cash = await this.payments.findByProviderPaymentId(
      target.provider,
      target.firstChargePricing.providerChargeId,
    )
    if (
      !cash ||
      cash.consumerId !== claim.consumerId ||
      cash.subscriptionId !== target.id ||
      cash.method.type !== 'CREDIT_CARD' ||
      cash.providerFinancialReviewPending ||
      cash.amount.amountInCents !==
        target.chargeAmount(target.firstChargePricing.providerChargeId).amountInCents ||
      target.amount.amountInCents - cash.amount.amountInCents !== BigInt(claim.amountInCents) ||
      !['REFUNDED', 'FAILED', 'EXPIRED', 'CANCELED'].includes(cash.status)
    )
      return false
    // A legacy REFUNDED label plus the original card total does not establish full returned money.
    // Qualified recorded cash is immutable truth; it does not need a fabricated new refund execution.
    if (cash.status === 'REFUNDED' && !cash.providerFullRefundEvidence) return false
    // Cover BOTH RPCs and local waits; neither the child read nor a later lookup can restart it.
    const readStartedAt = new Date(Date.now())
    const assertFresh = () => {
      const elapsed = Date.now() - readStartedAt.getTime()
      if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= 15_000)
        throw new ProviderObservationExpiredError()
    }
    const observed = await Promise.all([
      readPaymentSettlement(this.payments, this.gateway, cash, {
        expectedLocalReference: target.id,
      }),
      this.gateway.observeCreatedSubscription(target.providerSubscriptionId),
    ]).catch((error) => {
      if (
        error instanceof ConcurrencyConflictError ||
        error instanceof ProviderFinancialReviewRequiredError ||
        error instanceof ProviderObservationExpiredError
      )
        return null
      throw error
    })
    if (!observed) return false
    const [payment, subscription] = observed
    assertFresh()
    if (
      subscription.providerSubscriptionId !== target.providerSubscriptionId ||
      !['CANCELED', 'EXPIRED'].includes(subscription.status) ||
      subscription.method !== 'CREDIT_CARD' ||
      subscription.currency !== 'BRL' ||
      subscription.amountInCents !== target.amount.amountInCents ||
      subscription.planId !== target.providerPlanId ||
      subscription.intervalMonths !== target.intervalMonths ||
      subscription.repeats !== target.repeats ||
      (subscription.localReference !== null && subscription.localReference !== target.id) ||
      (payment.kind === 'OBSERVED' && payment.charge.amountInCents !== cash.amount.amountInCents)
    )
      return false
    const refunded =
      cash.status === 'REFUNDED' &&
      payment.kind === 'REFUNDED' &&
      cash.providerFullRefundEvidence !== null
    const unpaid =
      ['FAILED', 'EXPIRED', 'CANCELED'].includes(cash.status) &&
      cash.paidAt === null &&
      payment.kind === 'OBSERVED' &&
      !payment.charge.paidAt &&
      ['FAILED', 'EXPIRED'].includes(payment.charge.status) &&
      claim.startedAt !== null &&
      this.clock().getTime() - Date.parse(claim.startedAt) >= 120_000
    if (!refunded && !unpaid) return false
    const [currentCash, currentTarget] = await Promise.all([
      this.payments.findById(cash.id),
      this.subscriptions.findById(target.id),
    ])
    assertFresh()
    if (
      !currentCash ||
      !currentTarget ||
      currentCash.version !== cash.version ||
      currentTarget.version !== target.version
    )
      return false
    if (
      !source.releaseRevertedPlanChangeCredit(
        claim.changeId,
        target.id,
        cash.id,
        refunded ? 'TARGET_REFUNDED_AND_CANCELED' : 'TARGET_UNPAID_AND_CANCELED',
        new Date(),
      )
    )
      return false
    return {
      providerReadStartedAt: readStartedAt,
      creditReversal: {
        targetSubscriptionId: target.id,
        targetSubscriptionVersion: target.version,
        targetPaymentId: cash.id,
        targetPaymentVersion: cash.version,
      },
    }
  }
}

import type { SubscriptionCycleAccess } from '@sistemazero/core/billing'
import type { PaymentGateway, ProviderSubscription } from '../../domain/ports/payment-gateway.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type { SubscriptionOriginReader } from '../../domain/ports/subscription-origin-reader.port'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import { resolveBillingCycle } from '../../domain/subscription/billing-origin'
import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'

const unavailable = (): SubscriptionCycleAccess => ({
  version: 1,
  kind: 'REVIEW_REQUIRED',
  reason: 'PERIOD_UNAVAILABLE',
})

/** One calendar authority shared by creation, notification, retry, recovery and period repair. */
export class ResolveSubscriptionPeriodService {
  constructor(
    private readonly subscriptions: SubscriptionRepository,
    private readonly gateway: PaymentGateway,
    private readonly historicalOrigins?: SubscriptionOriginReader,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async resolve(
    subscription: SubscriptionAggregate,
    chargeId: string,
    observation?: { source: ProviderSubscription; observedAt: Date },
  ): Promise<SubscriptionCycleAccess> {
    return (await this.resolveEvidence(subscription, chargeId, observation)).access
  }

  /** Used only after the charge detail confirms identity, payment and amount. */
  async resolvePaid(
    subscription: SubscriptionAggregate,
    chargeId: string,
    payments: PaymentRepository,
  ) {
    return (await this.resolveEvidence(subscription, chargeId, undefined, payments)).access
  }

  async resolveEvidence(
    subscription: SubscriptionAggregate,
    chargeId: string,
    observation?: { source: ProviderSubscription; observedAt: Date },
    payments?: PaymentRepository,
    requirePrecedingCycle = false,
  ): Promise<{ access: SubscriptionCycleAccess; subscriptionVersion: number }> {
    let current = await this.current(subscription)
    const result = (access: SubscriptionCycleAccess) => ({
      access,
      subscriptionVersion: current.version,
    })
    const providerId = current.providerSubscriptionId
    if (!providerId || current.provider !== this.gateway.provider || current.provider !== 'EFI')
      return result(unavailable())
    if (!current.billingOrigin) {
      const initial = current.firstChargePricing?.providerChargeId
      const identity = initial
        ? { chargeId: initial, source: 'FIRST_CHARGE_PRICING' as const, reference: current.id }
        : await this.historicalOrigins?.findFirstCharge({
            subscriptionId: current.id,
            consumerId: current.consumerId,
            provider: current.provider,
            providerSubscriptionId: providerId,
            idempotencyKey: current.idempotencyKey,
          })
      if (!identity) return result(unavailable())
      current.registerBillingOrigin({ ...identity, recordedAt: this.clock().toISOString() })
      await this.subscriptions.save(current)
      current = await this.current(current, current.version + 1)
    }
    const origin = current.billingOrigin
    if (!origin) return result(unavailable())
    const started = observation?.observedAt ?? new Date(this.clock())
    const source = observation?.source ?? (await this.gateway.getSubscription(providerId))
    const observedAt = new Date(this.clock())
    if (observedAt < started || observedAt.getTime() - started.getTime() > 60_000)
      return result(unavailable())
    if (source.providerSubscriptionId !== providerId)
      return result({ version: 1, kind: 'REVIEW_REQUIRED', reason: 'SOURCE_DIVERGENCE' })
    const paidCycles =
      payments && current.intervalMonths === 1 && chargeId !== origin.identity.chargeId
        ? await payments.listVerifiedCycles(current.id, current.consumerId)
        : undefined
    const resolved = resolveBillingCycle({
      paidCycles,
      requirePrecedingCycle,
      origin,
      source: source.billingSource,
      providerPaymentId: chargeId,
      observedAt,
    })
    const fresh = await this.current(current)
    const persisted = fresh.billingOrigin
    if (!persisted || JSON.stringify(persisted.identity) !== JSON.stringify(origin.identity))
      throw new ValidationError('A origem mudou durante a conferência')
    // A concurrent first observer may win. confirmBillingCalendar keeps that
    // original observation, accepts equivalent facts and rejects a changed anchor.
    if (resolved.origin.calendar && !persisted.calendar) {
      fresh.confirmBillingCalendar(resolved.origin)
      await this.subscriptions.save(fresh)
      current = await this.current(fresh, fresh.version + 1)
    } else {
      if (resolved.origin.calendar) fresh.confirmBillingCalendar(resolved.origin)
      current = fresh
    }
    const finished = this.clock()
    return result(
      finished < started || finished.getTime() - started.getTime() > 60_000
        ? unavailable()
        : resolved.access,
    )
  }

  private async current(expected: SubscriptionAggregate, expectedVersion = expected.version) {
    const current = await this.subscriptions.findById(expected.id)
    if (
      !current ||
      current.version !== expectedVersion ||
      current.consumerId !== expected.consumerId ||
      current.provider !== expected.provider ||
      current.providerSubscriptionId !== expected.providerSubscriptionId ||
      current.providerPlanId !== expected.providerPlanId ||
      current.intervalMonths !== expected.intervalMonths ||
      current.amount.currency !== expected.amount.currency ||
      current.amount.amountInCents !== expected.amount.amountInCents
    )
      throw new ValidationError('A assinatura mudou durante a conferência')
    return current
  }
}

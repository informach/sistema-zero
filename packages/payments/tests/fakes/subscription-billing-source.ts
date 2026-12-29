import { saoPauloDayKey } from '@sistemazero/core/time'
import type { ProviderSubscriptionCharge } from '../../src/domain/ports/payment-gateway.port'
import type { SubscriptionBillingSource } from '../../src/domain/subscription/billing-origin'
import type { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import type { FakePixGateway } from './in-memory'

/** Explicit provider facts in a fixture; never chooses first identity from history/order. */
export function setBillingSource(
  gateway: FakePixGateway,
  providerId: string,
  planId: string,
  intervalMonths: number,
  charges: ProviderSubscriptionCharge[],
): void {
  gateway.setSubscriptionCharges(providerId, charges)
  const dated: SubscriptionBillingSource['charges'] = []
  for (const charge of charges) {
    if (!charge.createdAt || !Number.isFinite(charge.createdAt.getTime())) {
      gateway.subscriptionBillingSources.delete(providerId)
      return
    }
    dated.push({ chargeId: charge.chargeId, createdAt: charge.createdAt.toISOString() })
  }
  gateway.subscriptionBillingSources.set(providerId, {
    providerSubscriptionId: providerId,
    providerPlanId: planId,
    intervalMonths,
    charges: dated,
  })
}

/** A previous, immutable calendar observation, explicitly supplied by each legacy scenario. */
export function observedOrigin(
  subscription: SubscriptionAggregate,
  firstId: string,
  firstCreatedAt: Date,
): void {
  subscription.registerBillingOrigin({
    chargeId: firstId,
    source: 'CREATE_RESPONSE',
    reference: subscription.id,
    recordedAt: firstCreatedAt.toISOString(),
  })
  const origin = subscription.billingOrigin
  if (!origin) throw new Error('Fixture sem identidade inicial')
  subscription.confirmBillingCalendar({
    ...origin,
    calendar: {
      policy: 'EFI_CIVIL_SP_V1',
      firstChargeCreatedAt: firstCreatedAt.toISOString(),
      anchorDay: saoPauloDayKey(firstCreatedAt),
      observedAt: firstCreatedAt.toISOString(),
    },
  })
}

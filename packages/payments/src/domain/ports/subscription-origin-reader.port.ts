import type { BillingOriginIdentity } from '../subscription/billing-origin'

/** Reads an immutable historical creation receipt. Never reserves, completes or rewrites it. */
export interface SubscriptionOriginReader {
  findFirstCharge(input: {
    subscriptionId: string
    consumerId: string
    provider: string
    providerSubscriptionId: string
    idempotencyKey: string
  }): Promise<Omit<BillingOriginIdentity, 'recordedAt'> | null>
}

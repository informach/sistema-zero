import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { readPurchaseContractReference } from '../payment/purchase-contract-reference'
import { ValidationError } from '../shared/errors'
import type { SubscriptionAggregate } from './subscription.aggregate'

export interface InitialPaymentBinding {
  subscriptionId: string
  consumerId: string
  provider: string
  providerSubscriptionId: string
  providerPaymentId: string
  paymentId: string
}

/** Exact child identity, not a settlement or a cycle-position heuristic. */
export function assertInitialPaymentBinding(
  subscription: SubscriptionAggregate,
  child: {
    id: string
    subscriptionId: string | null
    consumerId: string
    provider: string
    providerPaymentId: string | null
    method: string
    currency: string
    amountInCents: bigint
    metadata: Record<string, unknown>
  },
  input: InitialPaymentBinding,
): void {
  if (
    !input.providerPaymentId ||
    input.providerPaymentId.length > 200 ||
    subscription.id !== input.subscriptionId ||
    subscription.consumerId !== input.consumerId ||
    subscription.provider !== input.provider ||
    subscription.providerSubscriptionId !== input.providerSubscriptionId ||
    subscription.initialProviderPaymentId !== input.providerPaymentId ||
    child.id !== input.paymentId ||
    child.subscriptionId !== subscription.id ||
    child.consumerId !== subscription.consumerId ||
    child.provider !== subscription.provider ||
    child.providerPaymentId !== input.providerPaymentId ||
    child.method !== 'CREDIT_CARD' ||
    child.currency !== subscription.amount.currency ||
    child.amountInCents !== subscription.chargeAmount(input.providerPaymentId).amountInCents ||
    (subscription.firstChargePricing?.providerChargeId != null &&
      subscription.firstChargePricing.providerChargeId !== input.providerPaymentId) ||
    canonicalJson(readPurchaseContractReference(child.metadata)) !==
      canonicalJson(readPurchaseContractReference(subscription.metadata))
  )
    throw new ValidationError('A cobrança inicial pertence a outro contrato financeiro')
}

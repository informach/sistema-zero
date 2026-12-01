import type { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import { assertInitialPaymentBinding } from '../../domain/subscription/initial-payment-binding'
import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'
import { buildCyclePayment } from '../subscription/cycle-payment'

/** Only the exact native identity retained from creation may materialize this pending child. */
export async function ensureInitialPayment(input: {
  subscription: SubscriptionAggregate
  payments: PaymentRepository
  subscriptions: SubscriptionRepository
}): Promise<PaymentAggregate | null> {
  const { subscription, payments, subscriptions } = input,
    providerPaymentId = subscription.initialProviderPaymentId,
    providerSubscriptionId = subscription.providerSubscriptionId
  if (providerPaymentId === null) return null
  if (!providerSubscriptionId) throw new ValidationError('A assinatura inicial não tem identidade')
  let payment = await payments.findByProviderPaymentId(subscription.provider, providerPaymentId)
  if (!payment) {
    const pending = buildCyclePayment({
      subscription,
      chargeId: providerPaymentId,
      status: 'PENDING',
    })
    try {
      await payments.save(pending)
    } catch (error) {
      if (!initialInsertConflict(error)) throw error
      // A competing durable insert may be adopted only after rechecking its exact ownership.
      payment = await payments.findByProviderPaymentId(subscription.provider, providerPaymentId)
      if (!payment) throw error
    }
    payment ??= await payments.findById(pending.id)
  }
  if (!payment) throw new ValidationError('A cobrança inicial não está disponível')
  const binding = {
    subscriptionId: subscription.id,
    consumerId: subscription.consumerId,
    provider: subscription.provider,
    providerSubscriptionId,
    providerPaymentId,
    paymentId: payment.id,
  }
  assertInitialPaymentBinding(
    subscription,
    { ...payment.toSnapshot(), method: payment.method.type },
    binding,
  )
  await subscriptions.bindInitialPayment(binding)
  const current = await payments.findById(payment.id)
  if (!current) throw new ValidationError('A cobrança inicial não está disponível')
  assertInitialPaymentBinding(
    subscription,
    { ...current.toSnapshot(), method: current.method.type },
    binding,
  )
  return current
}

function initialInsertConflict(error: unknown): boolean {
  let current = error
  for (let depth = 0; depth < 5 && current && typeof current === 'object'; depth++) {
    const value = current as { code?: unknown; constraint_name?: unknown; cause?: unknown }
    if (
      value.code === '23505' &&
      (value.constraint_name === 'payments_provider_payment_uq' ||
        value.constraint_name === 'payments_consumer_idem_uq')
    )
      return true
    current = value.cause
  }
  return false
}

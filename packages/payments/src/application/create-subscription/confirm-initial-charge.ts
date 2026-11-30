import type { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import { readPurchaseContractReference } from '../../domain/payment/purchase-contract-reference'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type {
  CreatedChargeObservation,
  ProviderCreationReader,
} from '../../domain/ports/provider-creation-observation'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'
import type { Logger } from '../../infrastructure/logging/logger'
import { buildCyclePayment } from '../subscription/cycle-payment'

/** The ID is supplied by this creation response, never selected from a later history/counter. */
export async function confirmInitialCharge(input: {
  subscription: SubscriptionAggregate
  chargeId: string
  payments: PaymentRepository
  subscriptions: SubscriptionRepository
  provider: ProviderCreationReader
  logger: Logger
}) {
  const { subscription, chargeId, payments, subscriptions, provider, logger } = input
  const providerSubscriptionId = subscription.providerSubscriptionId
  if (!providerSubscriptionId || subscription.provider !== provider.provider)
    throw new ValidationError('A assinatura ainda não tem identidade confirmada no provedor')
  function assertOwned(payment: PaymentAggregate): void {
    if (
      payment.subscriptionId !== subscription.id ||
      payment.consumerId !== subscription.consumerId ||
      payment.provider !== subscription.provider ||
      payment.providerPaymentId !== chargeId ||
      payment.method.type !== 'CREDIT_CARD' ||
      payment.amount.amountInCents !== subscription.chargeAmount(chargeId).amountInCents ||
      payment.amount.currency !== subscription.amount.currency
    )
      throw new ValidationError('A primeira cobrança pertence a outro contrato financeiro')
  }
  async function freshPayment(id: string): Promise<PaymentAggregate> {
    const current = await payments.findById(id)
    if (!current) throw new ValidationError('A primeira cobrança não está disponível')
    assertOwned(current)
    return current
  }
  let payment = await payments.findByProviderPaymentId(subscription.provider, chargeId)
  if (!payment) {
    const draft = buildCyclePayment({ subscription, chargeId, status: 'PENDING' })
    await payments.save(draft)
    payment = await payments.findById(draft.id)
  }
  if (!payment) throw new ValidationError('A primeira cobrança não está disponível')
  assertOwned(payment)
  if (payment.status === 'REFUNDED') return payment
  const started = Date.now()
  let proof: CreatedChargeObservation
  try {
    proof = await provider.observeCreatedCharge({ method: 'CREDIT_CARD', id: chargeId })
  } catch {
    logger.warn('subscription.initial_charge.observation_pending', {
      subscriptionId: subscription.id,
      paymentId: payment.id,
    })
    return freshPayment(payment.id)
  }
  payment = await freshPayment(payment.id)
  if (payment.status === 'REFUNDED') return payment
  const elapsed = Date.now() - started
  if (
    !Number.isFinite(elapsed) ||
    elapsed < 0 ||
    elapsed >= 15_000 ||
    proof.providerPaymentId !== chargeId ||
    proof.method !== 'CREDIT_CARD' ||
    proof.currency !== payment.amount.currency ||
    (proof.localReference !== null && proof.localReference !== subscription.id)
  ) {
    logger.error('subscription.initial_charge.observation_mismatch', {
      subscriptionId: subscription.id,
      paymentId: payment.id,
    })
    return payment
  }
  if (proof.amountInCents !== payment.amount.amountInCents) {
    if (
      payment.flagAmountMismatch({
        expectedInCents: payment.amount.amountInCents,
        paidInCents: proof.amountInCents,
      })
    )
      await payments.save(payment)
    logger.error('subscription.initial_charge.amount_mismatch', {
      subscriptionId: subscription.id,
      paymentId: payment.id,
    })
    return payment
  }
  if (proof.status === 'PAID') {
    if (!proof.paidAt || !Number.isFinite(proof.paidAt.getTime())) {
      logger.warn('subscription.initial_charge.payment_date_unavailable', {
        subscriptionId: subscription.id,
        paymentId: payment.id,
      })
      return payment
    }
    payment.confirmSubscriptionChargePaid({
      subscriptionId: subscription.id,
      provider: subscription.provider,
      providerPaymentId: chargeId,
      amount: subscription.chargeAmount(chargeId),
      paidAt: proof.paidAt,
      access: readPurchaseContractReference(subscription.metadata)
        ? { version: 1, kind: 'REVIEW_REQUIRED', reason: 'PERIOD_UNAVAILABLE' }
        : { kind: 'INITIAL_CAPTURE' },
    })
    await payments.save(payment)
    const paidAt = payment.paidAt
    if (!paidAt) throw new ValidationError('A confirmação não conservou a data efetiva da captura')
    await subscriptions.recordPaidCycle({
      subscriptionId: subscription.id,
      consumerId: subscription.consumerId,
      provider: subscription.provider,
      providerSubscriptionId,
      chargeId,
      paidAt,
    })
  } else if (proof.status === 'FAILED' && payment.status === 'PENDING') {
    payment.markFailed('Primeira cobrança recusada pelo provedor')
    await payments.save(payment)
  } else if (proof.status === 'EXPIRED' && payment.status === 'PENDING') {
    payment.markExpired()
    await payments.save(payment)
  }
  const stored = await payments.findById(payment.id)
  if (!stored) throw new ValidationError('A primeira cobrança não está disponível')
  return stored
}

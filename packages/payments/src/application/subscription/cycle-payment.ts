import type { SubscriptionCycleAccess } from '@sistemazero/core/billing'
import { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import { readPurchaseContractReference } from '../../domain/payment/purchase-contract-reference'
import type { ProviderChargeStatus } from '../../domain/ports/payment-gateway.port'
import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../domain/value-objects/idempotency-key'
import { PaymentMethod } from '../../domain/value-objects/payment-method'

/**
 * Constrói o **pagamento de um ciclo** de assinatura como um `PaymentAggregate` de
 * cartão (sem token — a Efí já cobrou o cartão guardado), ligado à assinatura-pai.
 * Reaproveita todo o pipeline de pagamento (outbox, evento `payment.paid`, entrega
 * de webhook ao consumidor). A `idempotencyKey` sintética + a unique
 * (consumerId, idempotencyKey) deduplicam a criação do ciclo entre entregas/réplicas.
 */
export function buildCyclePayment(input: {
  subscription: SubscriptionAggregate
  chargeId: string
  status: ProviderChargeStatus
  paidAt?: Date
  failureReason?: string
  cycleAccess?: SubscriptionCycleAccess
}): PaymentAggregate {
  const { subscription, chargeId, status, paidAt } = input

  // O Customer da assinatura já é um VO imutável validado na entrada —
  // compartilhar a instância é seguro e não revalida (um documento legado não
  // pode impedir a contabilização de um ciclo).
  const customer = subscription.customer ?? undefined
  const amount = subscription.chargeAmount(chargeId)
  const metadata = subscription.metadata
  delete metadata.planChangeCreditSource
  if (
    subscription.firstChargePricing &&
    subscription.firstChargePricing.providerChargeId !== chargeId
  )
    delete metadata.couponCode

  const payment = PaymentAggregate.create({
    consumerId: subscription.consumerId,
    amount,
    method: PaymentMethod.recurringCard(subscription.card),
    idempotencyKey: IdempotencyKey.create(`sub:${subscription.id}:charge:${chargeId}`),
    customer,
    // Propaga a metadata da ASSINATURA (leadId/offerId do funil) p/ o pagamento do
    // ciclo — stats por oferta e NFS-e enxergam a recorrência como qualquer venda.
    metadata: { ...metadata, subscriptionId: subscription.id },
    subscriptionId: subscription.id,
  })

  payment.registerProviderCharge({ providerPaymentId: chargeId })

  const access =
    input.cycleAccess ??
    (status === 'PAID' && readPurchaseContractReference(metadata)
      ? {
          version: 1 as const,
          kind: 'REVIEW_REQUIRED' as const,
          reason: 'PERIOD_UNAVAILABLE' as const,
        }
      : undefined)
  if (status === 'PAID' && access)
    payment.confirmSubscriptionChargePaid({
      subscriptionId: subscription.id,
      provider: subscription.provider,
      providerPaymentId: chargeId,
      amount,
      paidAt,
      access,
    })
  else if (status === 'PAID') payment.markPaid(paidAt)
  else if (status === 'FAILED')
    payment.markFailed(input.failureReason ?? 'Cobrança recorrente recusada pelo provedor')
  // PENDING (em análise): fica PENDING; a reconciliação/notificação fecha depois.

  return payment
}

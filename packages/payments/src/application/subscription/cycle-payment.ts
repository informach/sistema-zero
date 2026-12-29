import type { SubscriptionCycleAccess } from '@sistemazero/core/billing'
import { PaymentAggregate } from '../../domain/payment/payment.aggregate'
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
  // Histórico de mudanças do valor recorrente é da assinatura, não de cada ciclo.
  delete metadata.recurringAmountChanges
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

  if (status === 'PAID')
    payment.confirmSubscriptionChargePaid({
      subscriptionId: subscription.id,
      provider: subscription.provider,
      providerPaymentId: chargeId,
      amount,
      paidAt,
      access: input.cycleAccess ?? {
        version: 1,
        kind: 'REVIEW_REQUIRED',
        reason: 'PERIOD_UNAVAILABLE',
      },
    })
  else if (status === 'FAILED')
    payment.markFailed(input.failureReason ?? 'Cobrança recorrente recusada pelo provedor')
  // Contestada sem nunca ter sido vista paga aqui: nada foi concedido; a cobrança não vale.
  else if (status === 'CONTESTED') payment.markFailed('Cobrança recorrente contestada no provedor')
  // PENDING (em análise): fica PENDING; a reconciliação/notificação fecha depois.

  return payment
}

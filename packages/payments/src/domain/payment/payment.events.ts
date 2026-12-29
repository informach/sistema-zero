import type { SubscriptionCycleAccess } from '@sistemazero/core/billing'
import { PARTIAL_REFUND_UPDATED_EVENT } from '@sistemazero/core/commerce/family-refund-attribution'
import { DomainEvent } from '../shared/domain-event'

export class PaymentPartialRefundUpdatedEvent extends DomainEvent {
  readonly eventName = PARTIAL_REFUND_UPDATED_EVENT
  constructor(
    aggregateId: string,
    private readonly data: { consumerId: string; partialRefundId: string },
  ) {
    super(aggregateId)
  }
  toPayload(): Record<string, unknown> {
    return { paymentId: this.aggregateId, ...this.data }
  }
}

export class PaymentCreatedEvent extends DomainEvent {
  readonly eventName = 'payment.created'

  constructor(
    aggregateId: string,
    private readonly data: {
      consumerId: string
      amountInCents: string
      currency: string
      method: string
      idempotencyKey: string
    },
  ) {
    super(aggregateId)
  }

  toPayload(): Record<string, unknown> {
    return { paymentId: this.aggregateId, ...this.data }
  }
}

export class PaymentPaidEvent extends DomainEvent {
  readonly eventName = 'payment.paid'

  constructor(
    aggregateId: string,
    private readonly data: {
      consumerId: string
      providerPaymentId: string | null
      txid: string | null
      paidAt: string
      /** Assinatura-pai quando o pagamento é um CICLO de recorrência (senão null). */
      subscriptionId: string | null
      cycleAccess?: SubscriptionCycleAccess
    },
  ) {
    super(aggregateId)
  }

  toPayload(): Record<string, unknown> {
    return { paymentId: this.aggregateId, ...this.data }
  }
}

export class PaymentFailedEvent extends DomainEvent {
  readonly eventName = 'payment.failed'

  constructor(
    aggregateId: string,
    private readonly data: {
      consumerId: string
      reason: string
      /** Assinatura-pai quando o pagamento é um CICLO de recorrência (senão null). */
      subscriptionId: string | null
    },
  ) {
    super(aggregateId)
  }

  toPayload(): Record<string, unknown> {
    return { paymentId: this.aggregateId, ...this.data }
  }
}

export class PaymentSubscriptionPeriodConfirmedEvent extends DomainEvent {
  readonly eventName = 'payment.subscription_period_confirmed'
  constructor(
    aggregateId: string,
    private readonly data: {
      consumerId: string
      subscriptionId: string
      paidAt: string
      cycleAccess: SubscriptionCycleAccess
    },
  ) {
    super(aggregateId)
  }
  toPayload(): Record<string, unknown> {
    return { paymentId: this.aggregateId, ...structuredClone(this.data) }
  }
}

export class PaymentExpiredEvent extends DomainEvent {
  readonly eventName = 'payment.expired'

  constructor(
    aggregateId: string,
    private readonly data: { consumerId: string },
  ) {
    super(aggregateId)
  }

  toPayload(): Record<string, unknown> {
    // `consumerId` é obrigatório p/ o pipeline de webhook de saída rotear ao dono.
    return { paymentId: this.aggregateId, ...this.data }
  }
}

/**
 * Estorno TOTAL confirmado pelo provedor. Decisão 5 (24/12/2026): leva a assinatura do ciclo e o
 * período conferido dele (`cycleAccess`, só quando há) e o instante do estorno, para o consumidor
 * revogar só o que AQUELE pagamento concedeu.
 */
export class PaymentRefundedEvent extends DomainEvent {
  readonly eventName = 'payment.refunded'

  constructor(
    aggregateId: string,
    private readonly data: {
      consumerId: string
      subscriptionId: string | null
      refundedAt: string
      /**
       * MP-13: `chargeback` = contestação no cartão (o dinheiro saiu sem operação nossa);
       * `refund` = o estorno pedido pelo Admin. O consumidor revoga do mesmo jeito.
       */
      cause: 'refund' | 'chargeback'
      cycleAccess?: SubscriptionCycleAccess
    },
  ) {
    super(aggregateId)
  }

  toPayload(): Record<string, unknown> {
    return { paymentId: this.aggregateId, ...structuredClone(this.data) }
  }
}

/**
 * Devolução PARCIAL liquidada (o provedor confirmou pelo id da devolução). Uma por devolução:
 * `partialRefundId` distingue as várias do mesmo pagamento (a entrega deduplica por ela).
 * `settledRefundedInCents` é o total já devolvido do pagamento, contando esta.
 */
export class PaymentPartiallyRefundedEvent extends DomainEvent {
  readonly eventName = 'payment.partially_refunded'

  constructor(
    aggregateId: string,
    private readonly data: {
      consumerId: string
      partialRefundId: string
      amountInCents: string
      settledRefundedInCents: string
      paidAmountInCents: string
      completedAt: string
    },
  ) {
    super(aggregateId)
  }

  toPayload(): Record<string, unknown> {
    return { paymentId: this.aggregateId, ...this.data }
  }
}

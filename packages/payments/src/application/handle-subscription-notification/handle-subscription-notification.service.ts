import { randomUUID } from 'node:crypto'
import type { BillingPeriod, SubscriptionCycleAccess } from '@sistemazero/core/billing'
import type { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import { readPurchaseContractReference } from '../../domain/payment/purchase-contract-reference'
import type {
  PaymentGateway,
  ProviderCharge,
  ProviderChargeStatus,
} from '../../domain/ports/payment-gateway.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type { NotificationResult } from '../../domain/ports/provider-notification-queue.port'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import type { WebhookInbox } from '../../domain/ports/webhook-inbox.port'
import { ValidationError } from '../../domain/shared/errors'
import { Money } from '../../domain/value-objects/money'
import type { Logger } from '../../infrastructure/logging/logger'
import { ensureInitialPayment } from '../create-subscription/ensure-initial-payment'
import { creationNotificationOutcome } from '../provider-notification-outcome'
import type { RecoverProviderCreationService } from '../recover-provider-creation/recover-provider-creation.service'
import { readPaymentSettlement } from '../settlement/read-payment-settlement'
import {
  observeSettlementCharge,
  settlementChargeFromObservation,
} from '../settlement/read-settlement-charge'
import { buildCyclePayment } from '../subscription/cycle-payment'
import { subscriptionCycleAccess } from '../subscription-recovery/subscription-period'

/**
 * Processa as notificações da Efí (Cobranças) que pertencem a um **ciclo de
 * assinatura**. Chamado por `HandleBoletoNotificationService` (que resolve o token
 * uma vez e despacha as entradas com `subscriptionId` para cá), de forma isolada
 * por cobrança. Para cada ciclo:
 *  1. localiza a assinatura-pai por `providerSubscriptionId`;
 *  2. **re-consulta a cobrança na Efí** (fonte da verdade) via `getCardCharge`;
 *  3. dedupe por (assinatura + cobrança + status);
 *  4. cria o pagamento-ciclo na 1ª vez (ou transiciona o existente);
 *  5. sincroniza a assinatura-pai (ativa na 1ª paga; contabiliza o ciclo).
 */
export class HandleSubscriptionNotificationService {
  constructor(
    private readonly subscriptions: SubscriptionRepository,
    private readonly payments: PaymentRepository,
    private readonly gateway: PaymentGateway,
    private readonly inbox: WebhookInbox,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
    private readonly creationRecovery?: Pick<
      RecoverProviderCreationService,
      'recoverNotifiedSubscription'
    >,
  ) {}

  async handleParentNotification(input: {
    subscriptionId: string
    referenceConflict?: true
    localReference?: string
  }): Promise<NotificationResult> {
    const known = await this.subscriptions.findByProviderSubscriptionId(
      this.gateway.provider,
      input.subscriptionId,
    )
    if (known) return { kind: 'COMPLETE' }
    if (input.referenceConflict) return { kind: 'REVIEW', reason: 'REFERENCE_CONFLICT' }
    if (!this.creationRecovery)
      return { kind: 'REVIEW', reason: 'SUBSCRIPTION_HANDLER_UNAVAILABLE' }
    return creationNotificationOutcome(
      await this.creationRecovery.recoverNotifiedSubscription(
        input.subscriptionId,
        input.localReference,
      ),
    )
  }

  /** Queue disposition around the same canonical cycle settlement; never bypass the parent ledger. */
  async handleNotificationCycle(input: {
    chargeId: string
    subscriptionId?: string
    referenceConflict?: true
  }): Promise<NotificationResult> {
    const known = await this.payments.findByProviderPaymentId(this.gateway.provider, input.chargeId)
    if (known && !known.subscriptionId) return { kind: 'REVIEW', reason: 'PROVIDER_MISMATCH' }
    let parent = known?.subscriptionId
      ? await this.subscriptions.findById(known.subscriptionId)
      : input.subscriptionId
        ? await this.subscriptions.findByProviderSubscriptionId(
            this.gateway.provider,
            input.subscriptionId,
          )
        : null
    if (!known && input.referenceConflict) return { kind: 'REVIEW', reason: 'REFERENCE_CONFLICT' }
    if (!parent && input.subscriptionId) {
      const result = await this.handleParentNotification({
        subscriptionId: input.subscriptionId,
        referenceConflict: input.referenceConflict,
      })
      if (result.kind !== 'COMPLETE') return result
      parent = await this.subscriptions.findByProviderSubscriptionId(
        this.gateway.provider,
        input.subscriptionId,
      )
    }
    if (!parent?.providerSubscriptionId) return { kind: 'REVIEW', reason: 'SOURCE_MISSING' }
    if (
      parent.provider !== this.gateway.provider ||
      (input.subscriptionId && input.subscriptionId !== parent.providerSubscriptionId) ||
      (known &&
        (known.consumerId !== parent.consumerId ||
          known.subscriptionId !== parent.id ||
          known.method.type !== 'CREDIT_CARD'))
    )
      return { kind: 'REVIEW', reason: 'PROVIDER_MISMATCH' }
    if (known?.status === 'REFUNDED') return { kind: 'COMPLETE' }
    const observation = await this.reconcileCycle({
      subscriptionId: parent.providerSubscriptionId,
      chargeId: input.chargeId,
    })
    if (!observation) return { kind: 'RETRY', reason: 'SOURCE_CHANGED' }
    if (
      observation.status === 'PAID' &&
      observation.amountInCents !== parent.chargeAmount(input.chargeId).amountInCents
    )
      return { kind: 'REVIEW', reason: 'AMOUNT_MISMATCH' }
    const actual = await this.payments.findByProviderPaymentId(
      this.gateway.provider,
      input.chargeId,
    )
    if (observation.status === 'REFUNDED' && actual?.status !== 'REFUNDED')
      return { kind: 'REVIEW', reason: 'REFUND_REQUIRES_REVIEW' }
    const eventId = `sub:${parent.providerSubscriptionId}:charge:${input.chargeId}:${observation.status}`
    if (!(await this.inbox.isProcessed(this.gateway.provider, eventId)))
      return { kind: 'RETRY', reason: 'EVENT_BUSY' }
    if (observation.status === 'PAID' && actual?.status !== 'PAID' && actual?.status !== 'REFUNDED')
      return { kind: 'REVIEW', reason: 'PROVIDER_MISMATCH' }
    if (
      (observation.status === 'FAILED' || observation.status === 'EXPIRED') &&
      actual?.status === 'PAID'
    )
      return { kind: 'REVIEW', reason: 'PROVIDER_MISMATCH' }
    return { kind: 'COMPLETE' }
  }

  async handleCycle(input: { subscriptionId: string; chargeId: string }): Promise<void> {
    await this.reconcileCycle(input)
  }

  /** Same canonical settlement path; also exposes the fresh, sanitized observation to reconciliation. */
  async reconcileCycle(
    input: { subscriptionId: string; chargeId: string },
    expected?: {
      subscriptionId: string
      consumerId: string
      amountInCents: bigint
      period: BillingPeriod
    },
  ): Promise<
    | {
        providerPaymentId: string
        status: ProviderChargeStatus
        amountInCents: bigint
        observedAt: Date
      }
    | undefined
  > {
    const { subscriptionId, chargeId } = input

    const subscription = await this.subscriptions.findByProviderSubscriptionId(
      this.gateway.provider,
      subscriptionId,
    )
    if (!subscription) {
      // A assinatura pode ainda não ter sido persistida (corrida criação×notificação).
      // Reprocessável: a Efí reentrega.
      this.logger.warn('subscription.notification.subscription_not_found', {
        subscriptionId,
        chargeId,
      })
      return
    }
    if (
      expected &&
      (subscription.id !== expected.subscriptionId ||
        subscription.consumerId !== expected.consumerId ||
        subscription.amount.amountInCents !== expected.amountInCents)
    )
      throw new ValidationError('A conferência pertence a outra assinatura')

    await ensureInitialPayment({
      subscription,
      payments: this.payments,
      subscriptions: this.subscriptions,
    })
    const observedAt = new Date(this.clock())
    const chargeAmount = subscription.chargeAmount(chargeId)
    const purchaseReference = readPurchaseContractReference(subscription.metadata)
    let existing = await this.payments.findByProviderPaymentId(this.gateway.provider, chargeId)
    if (
      existing &&
      (existing.subscriptionId !== subscription.id ||
        existing.consumerId !== subscription.consumerId ||
        existing.method.type !== 'CREDIT_CARD')
    )
      throw new ValidationError('Cobrança já vinculada a outra assinatura')
    let charge: ProviderCharge
    let assertFresh: () => void
    let save: (target: PaymentAggregate) => Promise<void>
    if (existing) {
      const settlement = await readPaymentSettlement(this.payments, this.gateway, existing)
      if (settlement.kind === 'REFUNDED') return
      existing = settlement.payment
      charge = settlement.charge
      assertFresh = settlement.assertFresh
      save = async (target) => {
        if (target !== settlement.payment)
          throw new ValidationError('Observação pertence a outra captura')
        await settlement.save()
      }
    } else {
      // No owned capture exists to invalidate: retain warnings in the receipt, without a fake child.
      const frame = await observeSettlementCharge(this.gateway, {
        method: 'CREDIT_CARD',
        id: chargeId,
      })
      charge = settlementChargeFromObservation(frame.proof)
      assertFresh = frame.assertFresh
      save = async (target) => {
        frame.assertFresh()
        await this.payments.save(target, { providerReadStartedAt: new Date(frame.readStartedAt) })
      }
    }
    if (charge.providerPaymentId !== chargeId) {
      throw new ValidationError('Provedor retornou outra cobrança na confirmação do ciclo')
    }
    const observation = {
      providerPaymentId: charge.providerPaymentId,
      status: charge.status,
      amountInCents: charge.amountInCents,
      observedAt,
    }
    // Period evidence has its own event. A consumed money notification must not
    // prevent a later provider observation from completing a new purchase contract.
    if (
      charge.status === 'PAID' &&
      existing?.status === 'PAID' &&
      purchaseReference &&
      existing.cycleAccess?.kind !== 'VERIFIED_PERIOD'
    ) {
      const childReference = readPurchaseContractReference(existing.metadata)
      if (
        charge.amountInCents !== chargeAmount.amountInCents ||
        existing.subscriptionId !== subscription.id ||
        existing.consumerId !== subscription.consumerId ||
        childReference?.id !== purchaseReference.id ||
        childReference.hash !== purchaseReference.hash
      )
        throw new ValidationError('A observação do período pertence a outra captura')
      const proof = await this.observePeriod(
        subscriptionId,
        chargeId,
        subscription.intervalMonths,
        observedAt,
      )
      if (
        expected &&
        proof.access.kind === 'VERIFIED_PERIOD' &&
        (proof.access.period.startsAt !== expected.period.startsAt ||
          proof.access.period.endsAt !== expected.period.endsAt)
      )
        proof.access = { version: 1, kind: 'REVIEW_REQUIRED', reason: 'SOURCE_DIVERGENCE' }
      if (proof.access.kind === 'VERIFIED_PERIOD') {
        existing.confirmObservedSubscriptionPeriod({
          subscriptionId: subscription.id,
          provider: this.gateway.provider,
          providerPaymentId: chargeId,
          providerSubscriptionId: subscriptionId,
          amount: Money.fromCents(charge.amountInCents, subscription.amount.currency),
          period: proof.access.period,
          observedAt: proof.observedAt,
          confirmedAt: this.clock(),
          observationId: randomUUID(),
        })
        await save(existing)
      }
      assertFresh()
      await this.subscriptions.recordPaidCycle({
        subscriptionId: subscription.id,
        consumerId: subscription.consumerId,
        provider: this.gateway.provider,
        providerSubscriptionId: subscriptionId,
        chargeId,
        paidAt: charge.paidAt,
      })
      const moneyEventId = `sub:${subscriptionId}:charge:${chargeId}:PAID`
      await this.inbox.registerIfNew({
        provider: this.gateway.provider,
        eventId: moneyEventId,
        eventType: 'subscription.notification',
        payload: { subscriptionId, chargeId, status: 'PAID' },
      })
      await this.inbox.markProcessed(this.gateway.provider, moneyEventId)
      return observation
    }
    let authorizedAccess: SubscriptionCycleAccess | null = null
    if (expected && charge.status === 'PAID') {
      if (charge.amountInCents !== expected.amountInCents)
        throw new ValidationError('Valor recebido diverge da autorização original')
      authorizedAccess = subscriptionCycleAccess({
        providerSubscription: await this.gateway.getSubscription(subscriptionId),
        providerSubscriptionId: subscriptionId,
        providerPaymentId: chargeId,
        intervalMonths: subscription.intervalMonths,
        observedAt: this.clock(),
      })
      const checkedAt = this.clock()
      if (checkedAt < observedAt || checkedAt.getTime() - observedAt.getTime() > 60_000)
        throw new ValidationError('A observação da operadora venceu')
      // Money and access are distinct. Keep a paid receipt truthful without granting a different period.
      if (
        authorizedAccess.kind === 'VERIFIED_PERIOD' &&
        (authorizedAccess.period.startsAt !== expected.period.startsAt ||
          authorizedAccess.period.endsAt !== expected.period.endsAt)
      )
        authorizedAccess = { version: 1, kind: 'REVIEW_REQUIRED', reason: 'SOURCE_DIVERGENCE' }
    }

    // Dedupe por (assinatura + cobrança + status): o token só é consumido em
    // markProcessed → falha no meio NÃO descarta a reentrega. Status novo reprocessa.
    const eventId = `sub:${subscriptionId}:charge:${chargeId}:${charge.status}`
    const isNew = await this.inbox.registerIfNew({
      provider: this.gateway.provider,
      eventId,
      eventType: 'subscription.notification',
      payload: { subscriptionId, chargeId, status: charge.status },
    })
    if (!isNew) {
      this.logger.info('subscription.notification.duplicate_ignored', { eventId })
      return observation
    }

    let access: SubscriptionCycleAccess | { kind: 'INITIAL_CAPTURE' } = authorizedAccess ?? {
      kind: 'INITIAL_CAPTURE',
    }
    if (
      charge.status === 'PAID' &&
      !authorizedAccess &&
      (subscription.cyclesCompleted > 0 || purchaseReference !== undefined) &&
      existing?.status !== 'PAID'
    ) {
      try {
        access = purchaseReference
          ? (
              await this.observePeriod(
                subscriptionId,
                chargeId,
                subscription.intervalMonths,
                observedAt,
              )
            ).access
          : subscriptionCycleAccess({
              providerSubscription: await this.gateway.getSubscription(subscriptionId),
              providerSubscriptionId: subscriptionId,
              providerPaymentId: chargeId,
              intervalMonths: subscription.intervalMonths,
              observedAt: this.clock(),
            })
      } catch {
        access = { version: 1, kind: 'REVIEW_REQUIRED', reason: 'PERIOD_UNAVAILABLE' }
      }
    }

    assertFresh()
    if (existing) {
      if (
        existing.subscriptionId !== subscription.id ||
        existing.consumerId !== subscription.consumerId
      ) {
        throw new ValidationError('Cobrança já vinculada a outra assinatura')
      }
      // Ciclo já registrado (ex.: criado na assinatura ou em análise): transiciona.
      if (charge.status === 'PAID') {
        if (charge.amountInCents !== chargeAmount.amountInCents) {
          this.logAmountMismatch(subscription.id, chargeId, subscription, charge)
          return observation
        }
        existing.confirmSubscriptionChargePaid({
          access,
          subscriptionId: subscription.id,
          provider: this.gateway.provider,
          providerPaymentId: chargeId,
          amount: Money.fromCents(charge.amountInCents, subscription.amount.currency),
          paidAt: charge.paidAt,
        })
      } else if (charge.status === 'EXPIRED' && existing.status === 'PENDING') {
        existing.markExpired()
      } else if (charge.status === 'FAILED' && existing.status === 'PENDING') {
        existing.markFailed(
          charge.failureReason ?? 'Cobrança recorrente cancelada/não paga no provedor',
        )
      } else {
        this.logger.info('subscription.notification.no_op', {
          chargeId,
          chargeStatus: charge.status,
          paymentStatus: existing.status,
        })
        await this.inbox.markProcessed(this.gateway.provider, eventId)
        return observation
      }
      await save(existing)
    } else {
      // 1ª vez que vemos esta cobrança: cria o pagamento-ciclo.
      if (charge.status === 'PAID' && charge.amountInCents !== chargeAmount.amountInCents) {
        // Keep the unresolved receipt available for a later, fresh administrative review.
        this.logAmountMismatch(subscription.id, chargeId, subscription, charge)
        return observation
      }
      const cyclePayment = buildCyclePayment({
        subscription,
        chargeId,
        status: charge.status,
        paidAt: charge.paidAt,
        failureReason: charge.failureReason,
        cycleAccess: access.kind === 'INITIAL_CAPTURE' ? undefined : access,
      })
      // A concurrent insert requires a fresh provider GET on retry, never positive-proof rebasing.
      await save(cyclePayment)
    }

    // Sincroniza a assinatura-pai apenas em cobrança PAGA. Um ciclo FALHO/EXPIRADO
    // NÃO cancela a assinatura (a Efí pode tentar de novo) — o status da assinatura
    // só muda por sinal próprio (cancelamento/expiração).
    if (charge.status === 'PAID') {
      assertFresh()
      await this.subscriptions.recordPaidCycle({
        subscriptionId: subscription.id,
        consumerId: subscription.consumerId,
        provider: this.gateway.provider,
        providerSubscriptionId: subscriptionId,
        chargeId,
        paidAt: charge.paidAt,
      })
    }

    await this.inbox.markProcessed(this.gateway.provider, eventId)
    this.logger.info('subscription.notification.processed', {
      subscriptionId: subscription.id,
      chargeId,
      chargeStatus: charge.status,
    })
    return observation
  }

  private async observePeriod(
    subscriptionId: string,
    chargeId: string,
    intervalMonths: number,
    startedAt: Date,
  ): Promise<{ access: SubscriptionCycleAccess; observedAt: Date }> {
    try {
      const source = await this.gateway.getSubscription(subscriptionId),
        checkedAt = new Date(this.clock())
      if (
        !Number.isFinite(checkedAt.getTime()) ||
        checkedAt < startedAt ||
        checkedAt.getTime() - startedAt.getTime() > 60_000
      )
        throw new ValidationError('A observação da origem venceu')
      const charge = source.charges.filter((item) => item.chargeId === chargeId)
      const access: SubscriptionCycleAccess =
        charge.length === 1 && charge[0]?.status === 'PAID'
          ? subscriptionCycleAccess({
              providerSubscription: source,
              providerSubscriptionId: subscriptionId,
              providerPaymentId: chargeId,
              intervalMonths,
              observedAt: checkedAt,
            })
          : { version: 1, kind: 'REVIEW_REQUIRED', reason: 'SOURCE_DIVERGENCE' }
      return { access, observedAt: checkedAt }
    } catch {
      return {
        access: { version: 1, kind: 'REVIEW_REQUIRED', reason: 'PERIOD_UNAVAILABLE' },
        observedAt: new Date(this.clock()),
      }
    }
  }

  private logAmountMismatch(
    subscriptionId: string,
    chargeId: string,
    subscription: { amount: { amountInCents: bigint } },
    charge: { amountInCents: bigint },
  ): void {
    this.logger.error('subscription.notification.amount_mismatch', {
      subscriptionId,
      chargeId,
      expected: subscription.amount.amountInCents.toString(),
      got: charge.amountInCents.toString(),
    })
  }
}

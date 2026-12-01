import { CreditSourceBusyError } from '../../domain/payment/plan-change-credit'
import type {
  CreateCardSubscriptionInput,
  PaymentGateway,
} from '../../domain/ports/payment-gateway.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import { SubscriptionActivationRejectedError } from '../../domain/subscription/activation-rejected.error'
import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'
import type { Logger } from '../../infrastructure/logging/logger'
import type { HandleSubscriptionNotificationService } from '../handle-subscription-notification/handle-subscription-notification.service'
import { toSubscriptionView } from '../mappers/subscription-view'
import { ensureInitialPayment } from './ensure-initial-payment'
import { PlanChangeCreditService } from './plan-change-credit.service'

/** Two-step provider creation persists both identities BEFORE the non-repeatable activation. */
export class FirstChargeSetupService {
  constructor(
    private readonly subscriptions: SubscriptionRepository,
    private readonly payments: PaymentRepository,
    private readonly gateway: PaymentGateway,
    private readonly cycles: HandleSubscriptionNotificationService,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async create(
    subscription: SubscriptionAggregate,
    input: CreateCardSubscriptionInput,
    assertAuthority?: () => Promise<void>,
  ) {
    await this.assertCreditBound(subscription)
    await this.subscriptions.save(subscription)
    await assertAuthority?.()
    const prepared = await this.gateway.prepareCardSubscription(input)
    let stored = await this.required(subscription.id)
    stored.registerProviderSubscription(prepared.providerSubscriptionId)
    stored.registerFirstCharge(prepared.firstChargeId)
    stored.registerInitialProviderPayment(prepared.firstChargeId)
    await this.subscriptions.save(stored)
    stored = await this.required(subscription.id)
    await ensureInitialPayment({
      subscription: stored,
      payments: this.payments,
      subscriptions: this.subscriptions,
    })
    // POST is never retried. An ambiguous answer is recovered by GET and the worker.
    try {
      await assertAuthority?.()
      const activated = await this.gateway.activateCardSubscription(
        prepared.providerSubscriptionId,
        input,
      )
      if (
        activated.providerSubscriptionId !== prepared.providerSubscriptionId ||
        (activated.firstChargeId && activated.firstChargeId !== prepared.firstChargeId)
      )
        throw new ValidationError('Provedor retornou outra assinatura/cobrança')
    } catch (error) {
      if (error instanceof SubscriptionActivationRejectedError) {
        stored = await this.required(stored.id)
        if (
          stored.requestCancellation(
            { origin: 'CONSUMER', actorId: 'system:first-charge-rejected' },
            this.clock(),
          )
        )
          await this.subscriptions.save(stored)
      }
      this.logger.warn('subscription.first_charge.activation_requires_reconciliation', {
        subscriptionId: stored.id,
      })
    }
    try {
      await this.resume(stored.id)
    } catch {
      // Durable worker resumes; return the existing payment identity for polling, never charge again.
      this.logger.error('subscription.first_charge.setup_pending', { subscriptionId: stored.id })
    }
    return this.view(await this.required(stored.id))
  }

  async view(subscription: SubscriptionAggregate) {
    const id = subscription.firstChargePricing?.providerChargeId
    if (!id)
      throw new ValidationError(
        'Não foi possível preparar a assinatura. Nenhuma cobrança foi iniciada.',
      )
    const payment = subscription.initialProviderPaymentId
      ? await ensureInitialPayment({
          subscription,
          payments: this.payments,
          subscriptions: this.subscriptions,
        })
      : await this.payments.findByProviderPaymentId(this.gateway.provider, id)
    return toSubscriptionView(
      subscription,
      payment
        ? {
            id: payment.id,
            status: payment.status,
            paidAt: payment.paidAt?.toISOString() ?? null,
          }
        : null,
    )
  }

  async resume(id: string): Promise<void> {
    let subscription = await this.required(id)
    if (
      !subscription.providerSubscriptionId &&
      (await new PlanChangeCreditService(
        this.payments,
        this.subscriptions,
        this.gateway,
        this.clock,
      ).closeUnstartedDraft(subscription))
    )
      return
    const pricing = subscription.firstChargePricing
    const providerId = subscription.providerSubscriptionId
    if (!pricing || pricing.renewalPriceConfirmed || !providerId || !pricing.providerChargeId)
      return
    if (subscription.initialProviderPaymentId)
      await ensureInitialPayment({
        subscription,
        payments: this.payments,
        subscriptions: this.subscriptions,
      })
    if (subscription.status === 'CANCELED' || subscription.status === 'EXPIRED') return
    await this.assertCreditBound(subscription)
    const source = await this.gateway.getSubscription(providerId)
    if (source.providerSubscriptionId !== providerId)
      throw new ValidationError('Assinatura divergente no provedor')
    // Record actual money even if renewal setup needs cancellation. Uses authoritative charge GET.
    try {
      await this.cycles.handleCycle({
        subscriptionId: providerId,
        chargeId: pricing.providerChargeId,
      })
    } catch {
      this.logger.error('subscription.first_charge.receipt_reconciliation_pending', {
        subscriptionId: id,
      })
    }
    const firstPayment = await this.payments.findByProviderPaymentId(
      this.gateway.provider,
      pricing.providerChargeId,
    )
    subscription = await this.required(id)
    if (source.status === 'CANCELED' || source.status === 'EXPIRED') {
      source.status === 'CANCELED'
        ? subscription.cancel(this.clock())
        : subscription.expire('EXTERNAL', this.clock())
      await this.subscriptions.save(subscription)
      return
    }
    const overdue = this.clock().getTime() - subscription.createdAt.getTime() >= 86_400_000
    const firstFailed = firstPayment?.status === 'FAILED' || firstPayment?.status === 'EXPIRED'
    if (source.status === 'ACTIVE' && !firstFailed && !subscription.cancelRequestedAt) {
      try {
        if (source.amountInCents !== subscription.amount.amountInCents) {
          await this.gateway.updateSubscriptionAmount(
            providerId,
            subscription.amount,
            subscription.description ?? 'Assinatura',
          )
          const verified = await this.gateway.getSubscription(providerId)
          if (
            verified.providerSubscriptionId !== providerId ||
            verified.status !== 'ACTIVE' ||
            verified.amountInCents !== subscription.amount.amountInCents
          )
            throw new ValidationError('Preço da renovação ainda não confirmado')
        }
        subscription = await this.required(id)
        if (subscription.status === 'CANCELED' || subscription.status === 'EXPIRED') return
        // Keep the durable job until the first receipt settles; a declined first charge must
        // never leave a second active subscription when the purchaser retries another card.
        if (firstPayment?.status === 'PAID') subscription.confirmRenewalPrice()
        if (subscription.status === 'PENDING') subscription.activate()
        await this.subscriptions.save(subscription)
        if (firstPayment?.status === 'PAID' || !overdue) return
      } catch (error) {
        if (!overdue) throw error
      }
    }
    if (overdue || firstFailed || subscription.cancelRequestedAt) {
      subscription = await this.required(id)
      if (
        subscription.requestCancellation(
          { origin: 'CONSUMER', actorId: 'system:first-charge-setup' },
          this.clock(),
        )
      )
        await this.subscriptions.save(subscription)
      await this.gateway.cancelSubscription(providerId)
      const canceled = await this.gateway.getSubscription(providerId)
      if (
        canceled.providerSubscriptionId !== providerId ||
        !['CANCELED', 'EXPIRED'].includes(canceled.status)
      )
        throw new ValidationError('Cancelamento preventivo ainda não confirmado')
      subscription = await this.required(id)
      canceled.status === 'CANCELED'
        ? subscription.cancel(this.clock())
        : subscription.expire('EXTERNAL', this.clock())
      await this.subscriptions.save(subscription)
      this.logger.error('subscription.first_charge.renewal_canceled', { subscriptionId: id })
    }
  }

  /** O worker só retoma o destino preparado com a mesma fonte durável de financiamento. */
  private async assertCreditBound(subscription: SubscriptionAggregate): Promise<void> {
    if (!subscription.firstChargePricing || !subscription.metadata.planChangeId) return
    const sourceId = subscription.metadata.planChangeCreditSource
    if (typeof sourceId !== 'string') throw new CreditSourceBusyError()
    const source = await this.payments.findById(sourceId)
    const credit = source?.planChangeCredit
    if (
      !credit ||
      credit.targetSubscriptionId !== subscription.id ||
      credit.changeId !== subscription.metadata.planChangeId ||
      credit.consumerId !== subscription.consumerId ||
      credit.accountId !== subscription.metadata.accountUserId ||
      credit.targetLeadId !== subscription.metadata.leadId ||
      credit.targetIdempotencyKey !== subscription.idempotencyKey ||
      !['EXECUTING', 'UNKNOWN', 'APPLIED'].includes(credit.state)
    )
      throw new CreditSourceBusyError()
  }

  private async required(id: string) {
    const subscription = await this.subscriptions.findById(id)
    if (!subscription) throw new ValidationError('Assinatura não encontrada')
    return subscription
  }
}

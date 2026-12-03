import { CreditSourceBusyError } from '../../domain/payment/plan-change-credit'
import type {
  CreateCardSubscriptionInput,
  PaymentGateway,
  ProviderSubscription,
  ProviderSubscriptionConfiguration,
} from '../../domain/ports/payment-gateway.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import { ValidationError } from '../../domain/shared/errors'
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
    stored.registerBillingOrigin({
      chargeId: prepared.firstChargeId,
      source: 'PREPARE_RESPONSE',
      reference: stored.id,
      recordedAt: this.clock().toISOString(),
    })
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
    } catch {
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
    if (subscription.provider !== this.gateway.provider || subscription.amount.currency !== 'BRL')
      throw new ValidationError('A preparação pertence a outro provedor ou moeda')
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
    // Money remains observable when the advisory configuration GET is down.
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
    subscription = await this.currentSetup(subscription)
    if (
      subscription.status === 'CANCELED' ||
      subscription.status === 'EXPIRED' ||
      subscription.cancelRequestedAt
    )
      return
    const source = await this.gateway.getSubscription(providerId)
    let configuration = this.configuration(subscription, source)
    if (configuration.status === 'CANCELED' || configuration.status === 'EXPIRED') {
      await this.recordEnding(subscription, configuration.status)
      return
    }
    if (configuration.status !== 'ACTIVE') {
      this.logger.warn('subscription.first_charge.activation_pending', { subscriptionId: id })
      return
    }
    if (typeof configuration.amountInCents !== 'bigint' || configuration.amountInCents < 1n)
      throw new ValidationError('Preço futuro ausente na fonte; configuração permanece pendente')
    if (configuration.amountInCents !== subscription.amount.amountInCents) {
      subscription = await this.currentSetup(subscription)
      if (
        subscription.status === 'CANCELED' ||
        subscription.status === 'EXPIRED' ||
        subscription.cancelRequestedAt
      )
        return
      await this.assertCreditBound(subscription)
      try {
        // Absolute desired state, not a debit. A lost reply is resolved by GET.
        await this.gateway.updateSubscriptionAmount(
          providerId,
          subscription.amount,
          subscription.description ?? 'Assinatura',
        )
      } catch {
        this.logger.warn('subscription.first_charge.price_update_requires_observation', {
          subscriptionId: id,
        })
      }
      configuration = this.configuration(
        subscription,
        await this.gateway.getSubscription(providerId),
      )
    }
    if (configuration.status === 'CANCELED' || configuration.status === 'EXPIRED') {
      await this.recordEnding(subscription, configuration.status)
      return
    }
    if (
      configuration.status !== 'ACTIVE' ||
      configuration.amountInCents !== subscription.amount.amountInCents
    ) {
      this.logger.error('subscription.first_charge.price_configuration_pending', {
        subscriptionId: id,
      })
      throw new ValidationError(
        'Preço da renovação ainda não confirmado; exige acompanhamento da equipe',
      )
    }
    subscription = await this.currentSetup(subscription)
    if (
      subscription.status === 'CANCELED' ||
      subscription.status === 'EXPIRED' ||
      subscription.cancelRequestedAt
    )
      return
    const firstPayment = await this.payments.findByProviderPaymentId(
      this.gateway.provider,
      pricing.providerChargeId,
    )
    if (
      firstPayment &&
      (firstPayment.subscriptionId !== id ||
        firstPayment.consumerId !== subscription.consumerId ||
        firstPayment.amount.amountInCents !==
          subscription.chargeAmount(pricing.providerChargeId).amountInCents ||
        firstPayment.amount.currency !== subscription.amount.currency)
    )
      throw new ValidationError('O recebimento inicial não corresponde à assinatura')
    let changed = false
    if (
      firstPayment?.status === 'PAID' &&
      !subscription.firstChargePricing?.renewalPriceConfirmed
    ) {
      subscription.confirmRenewalPrice()
      changed = true
    }
    if (subscription.status === 'PENDING') {
      subscription.activate()
      changed = true
    }
    if (changed) await this.subscriptions.save(subscription)
    if (firstPayment?.status !== 'PAID')
      this.logger.warn('subscription.first_charge.payment_pending', { subscriptionId: id })
  }

  private configuration(
    subscription: SubscriptionAggregate,
    source: ProviderSubscription,
  ): ProviderSubscriptionConfiguration {
    const configuration = source.configurationSource
    if (
      !configuration ||
      configuration.providerSubscriptionId !== subscription.providerSubscriptionId ||
      source.providerSubscriptionId !== subscription.providerSubscriptionId ||
      configuration.providerPlanId !== subscription.providerPlanId ||
      configuration.intervalMonths !== subscription.intervalMonths ||
      configuration.status !== source.status
    )
      throw new ValidationError('Configuração da assinatura não confirmada na fonte')
    return { ...configuration }
  }

  private async recordEnding(expected: SubscriptionAggregate, status: 'CANCELED' | 'EXPIRED') {
    const current = await this.currentSetup(expected)
    if (current.status === 'CANCELED' || current.status === 'EXPIRED') return
    status === 'CANCELED' ? current.cancel(this.clock()) : current.expire('EXTERNAL', this.clock())
    await this.subscriptions.save(current)
  }

  private async currentSetup(expected: SubscriptionAggregate) {
    const current = await this.required(expected.id)
    if (
      current.consumerId !== expected.consumerId ||
      current.provider !== expected.provider ||
      current.provider !== this.gateway.provider ||
      current.providerSubscriptionId !== expected.providerSubscriptionId ||
      current.providerPlanId !== expected.providerPlanId ||
      current.intervalMonths !== expected.intervalMonths ||
      current.amount.amountInCents !== expected.amount.amountInCents ||
      current.amount.currency !== expected.amount.currency ||
      current.firstChargePricing?.providerChargeId !==
        expected.firstChargePricing?.providerChargeId ||
      current.firstChargePricing?.amountInCents !== expected.firstChargePricing?.amountInCents
    )
      throw new ValidationError('A assinatura mudou durante a preparação')
    return current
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

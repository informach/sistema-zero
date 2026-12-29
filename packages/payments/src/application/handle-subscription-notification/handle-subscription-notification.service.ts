import type { BillingPeriod, SubscriptionCycleAccess } from '@sistemazero/core/billing'
import type { PaymentGateway, ProviderChargeStatus } from '../../domain/ports/payment-gateway.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import type { WebhookInbox } from '../../domain/ports/webhook-inbox.port'
import { ValidationError } from '../../domain/shared/errors'
import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'
import { Money } from '../../domain/value-objects/money'
import type { Logger } from '../../infrastructure/logging/logger'
import { ConcurrencyConflictError } from '../../infrastructure/persistence/drizzle/concurrency.error'
import { RecordChargebackService } from '../chargeback/record-chargeback.service'
import { buildCyclePayment } from '../subscription/cycle-payment'
import { ResolveSubscriptionPeriodService } from '../subscription-recovery/resolve-subscription-period.service'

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
  private readonly chargebacks: RecordChargebackService

  constructor(
    private readonly subscriptions: SubscriptionRepository,
    private readonly payments: PaymentRepository,
    private readonly gateway: PaymentGateway,
    private readonly inbox: WebhookInbox,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
    private readonly periods: ResolveSubscriptionPeriodService = new ResolveSubscriptionPeriodService(
      subscriptions,
      gateway,
      undefined,
      clock,
    ),
  ) {
    this.chargebacks = new RecordChargebackService(payments, gateway, logger, clock)
  }

  async handleCycle(input: { subscriptionId: string; chargeId: string }): Promise<void> {
    await this.reconcileCycle(input)
  }

  /** Recurring payments must use the same settlement path as notifications. */
  async handlePayment(paymentId: string): Promise<void> {
    const payment = await this.payments.findById(paymentId)
    const subscription = payment?.subscriptionId
      ? await this.subscriptions.findById(payment.subscriptionId)
      : null
    if (
      !payment ||
      !subscription?.providerSubscriptionId ||
      payment.provider !== this.gateway.provider ||
      subscription.provider !== payment.provider ||
      subscription.consumerId !== payment.consumerId ||
      !payment.providerPaymentId
    )
      throw new ValidationError('A cobrança não corresponde à assinatura')
    await this.handleCycle({
      subscriptionId: subscription.providerSubscriptionId,
      chargeId: payment.providerPaymentId,
    })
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
        subscription.chargeAmount(chargeId).amountInCents !== expected.amountInCents)
    )
      throw new ValidationError('A conferência pertence a outra assinatura')

    const observedAt = new Date(this.clock())
    const chargeAmount = subscription.chargeAmount(chargeId)
    const charge = await this.gateway.getCardCharge(chargeId)
    if (charge.providerPaymentId !== chargeId) {
      throw new ValidationError('Provedor retornou outra cobrança na confirmação do ciclo')
    }
    const observation = {
      providerPaymentId: charge.providerPaymentId,
      status: charge.status,
      amountInCents: charge.amountInCents,
      observedAt,
    }
    let access: SubscriptionCycleAccess = {
      version: 1,
      kind: 'REVIEW_REQUIRED',
      reason: 'PERIOD_UNAVAILABLE',
    }
    if (charge.status === 'PAID' && charge.amountInCents === chargeAmount.amountInCents) {
      try {
        access = await this.periods.resolvePaid(subscription, chargeId, this.payments)
        const checkedAt = this.clock()
        if (checkedAt < observedAt || checkedAt.getTime() - observedAt.getTime() > 60_000)
          access = { version: 1, kind: 'REVIEW_REQUIRED', reason: 'PERIOD_UNAVAILABLE' }
      } catch {
        this.logger.warn('subscription.notification.period_pending', {
          subscriptionId: subscription.id,
          chargeId,
        })
      }
    }
    if (expected && charge.status === 'PAID') {
      if (charge.amountInCents !== expected.amountInCents)
        throw new ValidationError('Valor recebido diverge da autorização original')
      const checkedAt = this.clock()
      if (checkedAt < observedAt || checkedAt.getTime() - observedAt.getTime() > 60_000)
        throw new ValidationError('A observação da operadora venceu')
      // Money and access are distinct. Keep a paid receipt truthful without granting a different period.
      if (
        access.kind === 'VERIFIED_PERIOD' &&
        (access.period.startsAt !== expected.period.startsAt ||
          access.period.endsAt !== expected.period.endsAt)
      )
        access = { version: 1, kind: 'REVIEW_REQUIRED', reason: 'SOURCE_DIVERGENCE' }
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
      if (charge.status === 'PAID' && charge.amountInCents === chargeAmount.amountInCents)
        await this.enrichPaidPeriod(subscription, chargeId, access, observedAt)
      this.logger.info('subscription.notification.duplicate_ignored', { eventId })
      return observation
    }

    const existing = await this.payments.findByProviderPaymentId(this.gateway.provider, chargeId)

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
          await this.inbox.markProcessed(this.gateway.provider, eventId)
          return observation
        }
        if (existing.status === 'PAID') {
          await this.enrichPaidPeriod(subscription, chargeId, access, observedAt)
        } else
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
      } else if (charge.status === 'CONTESTED' && existing.status === 'PENDING') {
        // Nunca vimos o ciclo pago: nada foi concedido, a cobrança só não vale.
        existing.markFailed('Cobrança recorrente contestada no provedor')
      } else if (charge.status === 'CONTESTED' && existing.status === 'PAID') {
        // MP-13: contestação de um ciclo pago. O serviço relê a prova estrita e grava; o
        // `payment.refunded` leva o período do ciclo, e o funil revoga só ele.
        const outcome = await this.chargebacks.execute(existing.id)
        await this.inbox.markProcessed(this.gateway.provider, eventId)
        this.logger.info('subscription.notification.chargeback', {
          subscriptionId: subscription.id,
          chargeId,
          outcome,
        })
        return observation
      } else {
        this.logger.info('subscription.notification.no_op', {
          chargeId,
          chargeStatus: charge.status,
          paymentStatus: existing.status,
        })
        await this.inbox.markProcessed(this.gateway.provider, eventId)
        return observation
      }
      if (!(charge.status === 'PAID' && existing.status === 'PAID' && existing.events.length === 0))
        await this.payments.save(existing)
    } else {
      // 1ª vez que vemos esta cobrança: cria o pagamento-ciclo.
      if (charge.status === 'PAID' && charge.amountInCents !== chargeAmount.amountInCents) {
        // Mismatch determinístico → consome o dedupe e NÃO cria a linha (revisão manual).
        this.logAmountMismatch(subscription.id, chargeId, subscription, charge)
        await this.inbox.markProcessed(this.gateway.provider, eventId)
        return observation
      }
      const cyclePayment = buildCyclePayment({
        subscription,
        chargeId,
        status: charge.status,
        paidAt: charge.paidAt,
        failureReason: charge.failureReason,
        cycleAccess: access,
      })
      try {
        await this.payments.save(cyclePayment)
      } catch (error) {
        // Corrida: a unique (consumerId, idempotencyKey) / version barrou um 2º insert.
        // Recarrega e transiciona o ciclo existente (idempotente).
        if (error instanceof ConcurrencyConflictError) {
          const reloaded = await this.payments.findByProviderPaymentId(
            this.gateway.provider,
            chargeId,
          )
          if (reloaded && charge.status === 'PAID') {
            if (reloaded.consumerId !== subscription.consumerId) {
              throw new ValidationError('Cobrança já vinculada a outro consumidor')
            }
            if (reloaded.status === 'PAID') {
              await this.enrichPaidPeriod(subscription, chargeId, access, observedAt)
            } else {
              reloaded.confirmSubscriptionChargePaid({
                access,
                subscriptionId: subscription.id,
                provider: this.gateway.provider,
                providerPaymentId: chargeId,
                amount: Money.fromCents(charge.amountInCents, subscription.amount.currency),
                paidAt: charge.paidAt,
              })
              await this.payments.save(reloaded)
            }
          }
        } else {
          throw error
        }
      }
    }

    // Sincroniza a assinatura-pai apenas em cobrança PAGA. Um ciclo FALHO/EXPIRADO
    // NÃO cancela a assinatura (a Efí pode tentar de novo) — o status da assinatura
    // só muda por sinal próprio (cancelamento/expiração).
    if (charge.status === 'PAID') {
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

  private async enrichPaidPeriod(
    subscription: SubscriptionAggregate,
    chargeId: string,
    access: SubscriptionCycleAccess,
    observedAt: Date,
  ): Promise<void> {
    if (access.kind !== 'VERIFIED_PERIOD' || !subscription.providerSubscriptionId) return
    const payment = await this.payments.findByProviderPaymentId(this.gateway.provider, chargeId)
    if (payment?.status !== 'PAID' || payment.cycleAccess?.kind === 'VERIFIED_PERIOD') return
    if (
      payment.subscriptionId !== subscription.id ||
      payment.consumerId !== subscription.consumerId ||
      payment.provider !== subscription.provider ||
      payment.providerPaymentId !== chargeId ||
      payment.amount.currency !== subscription.amount.currency ||
      payment.amount.amountInCents !== subscription.chargeAmount(chargeId).amountInCents
    )
      throw new ValidationError('O período não corresponde ao pagamento recebido')
    payment.confirmSubscriptionPeriod(access.period, this.clock(), {
      actorId: 'system:provider-calendar:EFI_CIVIL_SP_V1',
      requestId: crypto.randomUUID(),
      providerSubscriptionId: subscription.providerSubscriptionId,
      sourceObservedAt: observedAt,
    })
    await this.payments.save(payment)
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

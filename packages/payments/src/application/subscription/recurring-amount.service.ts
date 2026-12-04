import type {
  RecurringAmountCommand,
  RecurringAmountReceipt,
} from '@sistemazero/core/commerce/family-order'
import { saoPauloDayKey } from '@sistemazero/core/time'
import type { PaymentGateway, ProviderSubscription } from '../../domain/ports/payment-gateway.port'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import {
  type RecurringAmountChange,
  RecurringAmountConflictError,
  RecurringAmountUnavailableError,
  recurringAmountOpen,
} from '../../domain/subscription/recurring-amount'
import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'
import { SubscriptionNotFoundError } from '../../domain/subscription/subscription.errors'
import type { SubscriptionOperationRepository } from '../../domain/subscription/subscription-operation'
import { Money } from '../../domain/value-objects/money'
import type { Logger } from '../../infrastructure/logging/logger'
import { ConcurrencyConflictError } from '../../infrastructure/persistence/drizzle/concurrency.error'

const DAY_MS = 24 * 60 * 60_000

/**
 * Valor das próximas cobranças da assinatura da base mensal (proposta Família: a criança extra
 * entra na mensalidade da base e sai dela). A mudança fica durável antes de tocar a Efí; os itens
 * da assinatura na Efí são trocados pelo estado absoluto (repetir é seguro) e a mudança só vale
 * quando a consulta da assinatura mostra o valor novo. Só muda longe da próxima cobrança e sem
 * cobrança em aberto: assim nenhuma cobrança nasce com um valor que o Payments não espera. Uma
 * cobrança que surja no meio da mudança vai para a equipe; a renovação com valor divergente já cai
 * na revisão do ciclo (`amountMismatch`).
 */
export class RecurringAmountService {
  constructor(
    private readonly subscriptions: SubscriptionRepository,
    private readonly operations: SubscriptionOperationRepository,
    private readonly gateway: PaymentGateway,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async request(
    consumerId: string,
    subscriptionId: string,
    command: RecurringAmountCommand,
  ): Promise<RecurringAmountReceipt> {
    let subscription = await this.load(consumerId, subscriptionId)
    const known = subscription.recurringAmountChanges.find(
      (item) => item.consumerId === consumerId && item.key === command.key,
    )
    if (known) {
      if (known.toCents !== String(command.amountCents) || known.itemName !== command.itemName)
        throw new RecurringAmountConflictError('Esta mudança já foi pedida com outro valor.')
      return this.reconcile(consumerId, subscriptionId, command.key)
    }
    if (subscription.recurringAmountChanges.some(recurringAmountOpen))
      throw new RecurringAmountConflictError('Outra mudança de valor ainda está em andamento.')
    const now = this.clock()
    if (await this.operations.findActiveForSubscription(subscription.id, now))
      throw new RecurringAmountUnavailableError(
        'Há uma troca de cartão, nova tentativa ou cancelamento em andamento nesta assinatura.',
      )
    const providerId = subscription.providerSubscriptionId
    if (!providerId) throw new RecurringAmountUnavailableError('A assinatura não está ativa.')
    const source = await this.gateway.getSubscription(providerId)
    this.assertChangeable(subscription, source, now)
    subscription.requestRecurringAmount(
      {
        consumerId,
        key: command.key,
        toCents: BigInt(command.amountCents),
        itemName: command.itemName,
        knownChargeIds: source.charges.map((charge) => charge.chargeId),
      },
      now,
    )
    try {
      await this.subscriptions.save(subscription)
    } catch (error) {
      if (!(error instanceof ConcurrencyConflictError)) throw error
      subscription = await this.load(consumerId, subscriptionId)
      const accepted = this.find(subscription, consumerId, command.key)
      if (!accepted)
        throw new RecurringAmountConflictError('A assinatura mudou ao mesmo tempo. Tente de novo.')
      if (
        accepted.toCents !== String(command.amountCents) ||
        accepted.itemName !== command.itemName
      )
        throw new RecurringAmountConflictError('Esta mudança já foi pedida com outro valor.')
    }
    this.logger.info('subscription.recurring_amount.requested', {
      subscriptionId,
      key: command.key,
    })
    return this.reconcile(consumerId, subscriptionId, command.key)
  }

  /** Confere na Efí e, se ainda der, troca os itens. Nunca muda o valor sem a Efí mostrar. */
  private async reconcile(
    consumerId: string,
    subscriptionId: string,
    key: string,
  ): Promise<RecurringAmountReceipt> {
    const subscription = await this.load(consumerId, subscriptionId)
    const change = this.find(subscription, consumerId, key)
    if (!change) throw new RecurringAmountConflictError('Mudança de valor desconhecida.')
    if (change.state !== 'REQUESTED') return receipt(subscription, change)
    const providerId = subscription.providerSubscriptionId
    if (!providerId) return receipt(subscription, change)
    let source: ProviderSubscription
    try {
      source = await this.gateway.getSubscription(providerId)
    } catch {
      this.logger.warn('subscription.recurring_amount.observation_pending', { subscriptionId, key })
      return receipt(subscription, change)
    }
    const known = new Set(change.knownChargeIds)
    if (source.charges.some((charge) => !known.has(charge.chargeId)))
      return this.resolve(
        subscription,
        change,
        'REVIEW',
        'Uma cobrança nova apareceu durante a mudança de valor; confira com qual valor ela saiu.',
      )
    const observed = source.configurationSource?.amountInCents
    if (observed === BigInt(change.toCents))
      return this.resolve(subscription, change, 'CONFIRMED', null)
    if (observed !== BigInt(change.fromCents))
      return this.resolve(
        subscription,
        change,
        'REVIEW',
        'A Efí mostra um valor recorrente diferente do esperado.',
      )
    const now = this.clock()
    if (!this.stillChangeable(subscription, source, now))
      return this.resolve(
        subscription,
        change,
        'ABANDONED',
        'A Efí manteve o valor anterior e a próxima cobrança está perto demais.',
      )
    try {
      // Estado absoluto, não débito: resposta perdida é resolvida pela consulta abaixo.
      await this.gateway.updateSubscriptionAmount(
        providerId,
        Money.fromCents(BigInt(change.toCents), subscription.amount.currency),
        change.itemName,
      )
    } catch {
      this.logger.warn('subscription.recurring_amount.update_requires_observation', {
        subscriptionId,
        key,
      })
    }
    try {
      const after = await this.gateway.getSubscription(providerId)
      if (after.charges.some((charge) => !known.has(charge.chargeId)))
        return this.resolve(
          subscription,
          change,
          'REVIEW',
          'Uma cobrança nova apareceu durante a mudança de valor; confira com qual valor ela saiu.',
        )
      if (after.configurationSource?.amountInCents === BigInt(change.toCents))
        return this.resolve(subscription, change, 'CONFIRMED', null)
    } catch {
      this.logger.warn('subscription.recurring_amount.observation_pending', { subscriptionId, key })
    }
    return receipt(subscription, change)
  }

  private async resolve(
    subscription: SubscriptionAggregate,
    change: RecurringAmountChange,
    outcome: 'CONFIRMED' | 'ABANDONED' | 'REVIEW',
    note: string | null,
  ): Promise<RecurringAmountReceipt> {
    const now = this.clock()
    if (subscription.resolveRecurringAmount(change.key, change.consumerId, outcome, note, now)) {
      try {
        await this.subscriptions.save(subscription)
      } catch (error) {
        if (!(error instanceof ConcurrencyConflictError)) throw error
        // Outro escritor gravou antes: a próxima repetição da chave confere de novo.
        const fresh = await this.load(change.consumerId, subscription.id)
        const current = this.find(fresh, change.consumerId, change.key) ?? change
        return receipt(fresh, current)
      }
      const log = outcome === 'CONFIRMED' ? 'info' : 'error'
      this.logger[log](`subscription.recurring_amount.${outcome.toLowerCase()}`, {
        subscriptionId: subscription.id,
        key: change.key,
      })
    }
    const after = this.find(subscription, change.consumerId, change.key) ?? change
    return receipt(subscription, after)
  }

  private assertChangeable(
    subscription: SubscriptionAggregate,
    source: ProviderSubscription,
    now: Date,
  ): void {
    const configuration = source.configurationSource
    if (
      source.providerSubscriptionId !== subscription.providerSubscriptionId ||
      configuration?.status !== 'ACTIVE' ||
      configuration.amountInCents !== subscription.amount.amountInCents
    )
      throw new RecurringAmountUnavailableError(
        'A assinatura na operadora não está ativa com o valor esperado.',
      )
    if (!this.stillChangeable(subscription, source, now))
      throw new RecurringAmountUnavailableError(
        'A próxima cobrança está perto demais ou há cobrança em aberto; tente depois dela.',
      )
  }

  /** Próxima cobrança a mais de um dia e nenhuma cobrança em aberto ou recusada por último. */
  private stillChangeable(
    subscription: SubscriptionAggregate,
    source: ProviderSubscription,
    now: Date,
  ): boolean {
    if (
      subscription.status !== 'ACTIVE' ||
      subscription.cancelRequestedAt ||
      source.configurationSource?.status !== 'ACTIVE'
    )
      return false
    const next = source.nextExecution
    if (!next || next <= saoPauloDayKey(new Date(now.getTime() + DAY_MS))) return false
    if (source.charges.some((charge) => charge.status === 'PENDING')) return false
    const latest = [...source.charges]
      .filter((charge) => charge.createdAt)
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))[0]
    return latest?.status !== 'FAILED'
  }

  private find(subscription: SubscriptionAggregate, consumerId: string, key: string) {
    return subscription.recurringAmountChanges.find(
      (item) => item.consumerId === consumerId && item.key === key,
    )
  }

  /** Assinatura de outro consumidor responde como inexistente. */
  private async load(consumerId: string, id: string): Promise<SubscriptionAggregate> {
    const subscription = await this.subscriptions.findById(id)
    if (!subscription || subscription.consumerId !== consumerId)
      throw new SubscriptionNotFoundError(id)
    return subscription
  }
}

function receipt(
  subscription: SubscriptionAggregate,
  change: RecurringAmountChange,
): RecurringAmountReceipt {
  return {
    subscriptionId: subscription.id,
    key: change.key,
    previousCents: Number(change.fromCents),
    amountCents: Number(change.toCents),
    state: change.state.toLowerCase() as RecurringAmountReceipt['state'],
    requestedAt: change.requestedAt,
    resolvedAt: change.resolvedAt,
    currentCents: Number(subscription.amount.amountInCents),
  }
}

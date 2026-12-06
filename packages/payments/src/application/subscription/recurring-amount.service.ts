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
/** Orçamento original deste RPC; não é takeover/lease da execução durável. */
const DISPATCH_BUDGET_MS = 30_000
function originalWindow(clock: () => Date): () => boolean {
  const started = clock().getTime(),
    monotonic = performance.now()
  let closed = !Number.isFinite(started)
  return () => {
    const now = clock().getTime()
    closed ||=
      !Number.isFinite(now) ||
      now < started ||
      now >= started + DISPATCH_BUDGET_MS ||
      performance.now() - monotonic >= DISPATCH_BUDGET_MS
    return !closed
  }
}

/**
 * Uma execução CAS por intenção; nenhum PUT é repetido, nem por replay/rede incerta.
 * ACK positivo é persistido antes do GET de confirmação. O preço só muda com esse ACK,
 * a configuração correta e nenhuma cobrança nova. Nenhum SQL lock atravessa RPC.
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
    const window = originalWindow(this.clock)
    let subscription = await this.load(consumerId, subscriptionId)
    const known = subscription.recurringAmountChanges.find(
      (item) => item.consumerId === consumerId && item.key === command.key,
    )
    if (known) {
      if (known.toCents !== String(command.amountCents) || known.itemName !== command.itemName)
        throw new RecurringAmountConflictError('Esta mudança já foi pedida com outro valor.')
      return this.reconcile(consumerId, subscriptionId, command.key, window)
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
    if (!window())
      throw new RecurringAmountUnavailableError('O prazo original da mudança terminou.')
    this.assertChangeable(subscription, source, this.clock())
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
    return this.reconcile(consumerId, subscriptionId, command.key, window)
  }

  /** EXECUTING retorna pendente. Só o vencedor da reserva pode chegar ao PUT. */
  private async reconcile(
    consumerId: string,
    subscriptionId: string,
    key: string,
    window: () => boolean,
  ): Promise<RecurringAmountReceipt> {
    const subscription = await this.load(consumerId, subscriptionId),
      change = this.find(subscription, consumerId, key)
    if (!change) throw new RecurringAmountConflictError('Mudança de valor desconhecida.')
    if (change.state !== 'REQUESTED') return receipt(subscription, change)
    if (change.execution?.outcome === 'ACKNOWLEDGED')
      return this.observeAcknowledged(consumerId, subscriptionId, key, change.execution.id)
    if (change.execution) return receipt(subscription, change)
    const executionId = crypto.randomUUID()
    if (!subscription.claimRecurringAmountExecution(key, consumerId, executionId, this.clock()))
      return receipt(subscription, change)
    try {
      await this.subscriptions.save(subscription)
    } catch (error) {
      if (!(error instanceof ConcurrencyConflictError)) throw error
      const fresh = await this.load(consumerId, subscriptionId),
        current = this.find(fresh, consumerId, key)
      if (!current) throw new RecurringAmountConflictError('Mudança de valor desconhecida.')
      return receipt(fresh, current)
    }

    const notSent = async (note: string) => {
      const fresh = await this.settleExecution(
        consumerId,
        subscriptionId,
        key,
        executionId,
        'NOT_SENT',
        note,
      )
      const current = this.find(fresh, consumerId, key)
      if (!current) throw new RecurringAmountConflictError('Mudança de valor desconhecida.')
      return receipt(fresh, current)
    }
    const providerId = subscription.providerSubscriptionId
    if (!providerId || !window())
      return notSent(
        'Nenhum PUT enviado: prazo original encerrado ou assinatura sem vínculo atual.',
      )
    let source: ProviderSubscription, activeOperation: boolean
    try {
      source = await this.gateway.getSubscription(providerId)
      activeOperation = !!(await this.operations.findActiveForSubscription(
        subscriptionId,
        this.clock(),
      ))
    } catch {
      return notSent('Nenhum PUT enviado: não foi possível requalificar a assinatura.')
    }
    // Releitura depois de todos os awaits externos, com o MESMO executor e orçamento.
    const fresh = await this.load(consumerId, subscriptionId),
      current = this.find(fresh, consumerId, key)
    if (!current) throw new RecurringAmountConflictError('Mudança de valor desconhecida.')
    if (
      current.state !== 'REQUESTED' ||
      current.execution?.id !== executionId ||
      current.execution.outcome !== 'EXECUTING'
    )
      return receipt(fresh, current)
    const known = new Set(current.knownChargeIds)
    if (
      !window() ||
      activeOperation ||
      fresh.providerSubscriptionId !== providerId ||
      fresh.amount.amountInCents !== BigInt(current.fromCents) ||
      source.providerSubscriptionId !== providerId ||
      source.configurationSource?.amountInCents !== BigInt(current.fromCents) ||
      source.charges.some((charge) => !known.has(charge.chargeId)) ||
      !this.stillChangeable(fresh, source, this.clock())
    )
      return notSent(
        'Nenhum PUT enviado: a assinatura, as cobranças ou o prazo mudaram antes do despacho.',
      )
    try {
      await this.gateway.updateSubscriptionAmount(
        providerId,
        Money.fromCents(BigInt(current.toCents), fresh.amount.currency),
        current.itemName,
        { singleAttempt: true },
      )
    } catch {
      const uncertain = await this.settleExecution(
        consumerId,
        subscriptionId,
        key,
        executionId,
        'UNKNOWN',
        'A única chamada pode ter alterado a Efí; exige conciliação, sem novo PUT.',
      )
      const recorded = this.find(uncertain, consumerId, key)
      if (!recorded) throw new RecurringAmountConflictError('Mudança de valor desconhecida.')
      return receipt(uncertain, recorded)
    }
    // Uma falha de ACK local não autoriza PUT de novo. Se já commitou, replay usa só GET.
    await this.settleExecution(consumerId, subscriptionId, key, executionId, 'ACKNOWLEDGED', null)
    return this.observeAcknowledged(consumerId, subscriptionId, key, executionId)
  }

  private async settleExecution(
    consumerId: string,
    id: string,
    key: string,
    executionId: string,
    outcome: 'ACKNOWLEDGED' | 'UNKNOWN' | 'NOT_SENT',
    note: string | null,
  ): Promise<SubscriptionAggregate> {
    for (let attempt = 0; attempt < 3; attempt++) {
      const fresh = await this.load(consumerId, id)
      if (
        !fresh.settleRecurringAmountExecution(
          key,
          consumerId,
          executionId,
          outcome,
          note,
          this.clock(),
        )
      )
        return fresh
      try {
        await this.subscriptions.save(fresh)
        return fresh
      } catch (error) {
        if (!(error instanceof ConcurrencyConflictError)) throw error
      }
    }
    throw new RecurringAmountUnavailableError(
      'Não foi possível registrar o resultado da execução única.',
    )
  }

  /** ACK persistido permite só observação; preço antigo/tempo não são prova de NÃO envio. */
  private async observeAcknowledged(
    consumerId: string,
    id: string,
    key: string,
    executionId: string,
  ): Promise<RecurringAmountReceipt> {
    const captured = await this.load(consumerId, id),
      before = this.find(captured, consumerId, key)
    if (!before) throw new RecurringAmountConflictError('Mudança de valor desconhecida.')
    if (
      before.state !== 'REQUESTED' ||
      before.execution?.id !== executionId ||
      before.execution.outcome !== 'ACKNOWLEDGED'
    )
      return receipt(captured, before)
    const providerId = captured.providerSubscriptionId
    if (!providerId)
      return this.resolve(
        captured,
        before,
        'REVIEW',
        'O vínculo da assinatura na Efí mudou depois do ACK.',
      )
    let source: ProviderSubscription
    try {
      source = await this.gateway.getSubscription(providerId)
    } catch {
      this.logger.warn('subscription.recurring_amount.observation_pending', {
        subscriptionId: id,
        key,
      })
      return receipt(captured, before)
    }
    const fresh = await this.load(consumerId, id),
      change = this.find(fresh, consumerId, key)
    if (!change) throw new RecurringAmountConflictError('Mudança de valor desconhecida.')
    if (
      change.state !== 'REQUESTED' ||
      change.execution?.id !== executionId ||
      change.execution.outcome !== 'ACKNOWLEDGED'
    )
      return receipt(fresh, change)
    const known = new Set(change.knownChargeIds)
    if (source.charges.some((charge) => !known.has(charge.chargeId)))
      return this.resolve(
        fresh,
        change,
        'REVIEW',
        'Uma cobrança nova apareceu durante a mudança de valor; confira com qual valor ela saiu.',
      )
    if (
      fresh.providerSubscriptionId !== providerId ||
      source.providerSubscriptionId !== providerId ||
      fresh.status !== 'ACTIVE' ||
      fresh.cancelRequestedAt ||
      source.configurationSource?.status !== 'ACTIVE'
    )
      return this.resolve(fresh, change, 'REVIEW', 'A assinatura mudou depois do ACK da execução.')
    const observed = source.configurationSource.amountInCents
    if (observed === BigInt(change.toCents)) return this.resolve(fresh, change, 'CONFIRMED', null)
    if (observed !== BigInt(change.fromCents))
      return this.resolve(
        fresh,
        change,
        'REVIEW',
        'A Efí mostra um valor recorrente diferente do esperado.',
      )
    return receipt(fresh, change)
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

/**
 * O contrato do funil continua com quatro estados: a resolução da equipe chega como `confirmed`
 * (o valor novo vale) ou `abandoned` (a mensalidade ficou com o valor anterior; o funil pede de
 * novo com outra chave, como em qualquer mudança não feita).
 */
function receiptState(state: RecurringAmountChange['state']): RecurringAmountReceipt['state'] {
  if (state === 'TEAM_CONFIRMED') return 'confirmed'
  if (state === 'TEAM_RESTORED') return 'abandoned'
  return state.toLowerCase() as RecurringAmountReceipt['state']
}

export function receipt(
  subscription: SubscriptionAggregate,
  change: RecurringAmountChange,
): RecurringAmountReceipt {
  return {
    subscriptionId: subscription.id,
    key: change.key,
    previousCents: Number(change.fromCents),
    amountCents: Number(change.toCents),
    state: receiptState(change.state),
    requestedAt: change.requestedAt,
    resolvedAt: change.resolvedAt,
    currentCents: Number(subscription.amount.amountInCents),
  }
}

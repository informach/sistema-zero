import type {
  RecurringAmountReviewDetail,
  RecurringAmountReviewItem,
  RecurringAmountReviewList,
  RecurringAmountTeamResolutionRequest,
} from '@sistemazero/core/commerce/family-order'
import { ForbiddenError } from '@sistemazero/core/http'
import type { PaymentGateway, ProviderSubscription } from '../../domain/ports/payment-gateway.port'
import type { RecurringAmountReviewRepository } from '../../domain/ports/recurring-amount-review.port'
import type { CurrentRecurringReviewAuthority } from '../../domain/subscription/current-recurring-review-authority'
import {
  type RecurringAmountChange,
  RecurringAmountConflictError,
  RecurringAmountUnavailableError,
} from '../../domain/subscription/recurring-amount'
import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'
import { SubscriptionNotFoundError } from '../../domain/subscription/subscription.errors'
import type { Logger } from '../../infrastructure/logging/logger'
import { ConcurrencyConflictError } from '../../infrastructure/persistence/drizzle/concurrency.error'

const LIST_LIMIT = 100

/**
 * A fila da equipe para a mensalidade da família (proposta Família, extras na mensalidade): a
 * mudança de valor recorrente que o Payments pôs em `REVIEW` (cobrança nova no meio, valor
 * desconhecido na Efí ou chamada única incerta) não se resolve sozinha nem segura a família para
 * sempre. A equipe vê a mudança e a Efí lida AGORA, confere a cobrança do meio fora daqui e fecha:
 * o valor novo vale (só se a Efí cobra o novo) ou o anterior continua (só se a Efí cobra o
 * anterior). Nenhuma chamada de escrita à Efí: a resolução só registra o que a Efí já mostra.
 */
export class RecurringAmountReviewService {
  constructor(
    private readonly query: RecurringAmountReviewRepository,
    private readonly gateway: PaymentGateway,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async list(current: CurrentRecurringReviewAuthority): Promise<RecurringAmountReviewList> {
    current.assertFor(null, 'list', {})
    const ids = await this.query.listSubscriptionIdsInReview(LIST_LIMIT, current)
    const items: RecurringAmountReviewItem[] = []
    for (const id of ids) {
      const subscription = await this.query.findById(id, current)
      const change = subscription ? inReview(subscription) : null
      if (subscription && change) items.push(item(subscription, change))
    }
    current.assertCurrent()
    return { items }
  }

  async detail(
    subscriptionId: string,
    current: CurrentRecurringReviewAuthority,
  ): Promise<RecurringAmountReviewDetail> {
    current.assertFor(subscriptionId, 'detail', {})
    const subscription = await this.load(subscriptionId, current)
    const change = inReview(subscription)
    if (!change)
      throw new RecurringAmountConflictError('Esta assinatura não tem mudança em revisão.')
    const source = await this.read(subscription, current)
    return detail(subscription, change, source)
  }

  async resolve(
    actorId: string,
    subscriptionId: string,
    input: RecurringAmountTeamResolutionRequest,
    current: CurrentRecurringReviewAuthority,
  ): Promise<RecurringAmountReviewDetail> {
    current.assertFor(subscriptionId, 'resolve', input)
    if (current.actorId !== actorId) throw new ForbiddenError('Operador de outra revisão.')
    const outcome = input.resolution === 'new_amount' ? 'TEAM_CONFIRMED' : 'TEAM_RESTORED'
    const before = await this.load(subscriptionId, current)
    const known = find(before, input.consumerId, input.key)
    if (!known) throw new RecurringAmountConflictError('Mudança de valor desconhecida.')
    // Repetir a mesma resolução devolve o estado, sem ler a Efí de novo.
    if (known.state === outcome) {
      if (known.resolvedBy !== actorId || known.note !== input.note.trim())
        throw new RecurringAmountConflictError(
          'Esta resolução já foi gravada com outro corpo ou operador.',
        )
      current.assertCurrent()
      return detail(before, known, null)
    }
    if (known.state !== 'REVIEW')
      throw new RecurringAmountConflictError('Esta mudança não está em revisão.')
    if (
      outcome === 'TEAM_CONFIRMED'
        ? known.execution?.outcome !== 'ACKNOWLEDGED'
        : known.execution?.outcome !== 'NOT_SENT'
    )
      throw new RecurringAmountConflictError(
        'A execução original ainda não tem prova terminal para esta resolução.',
      )
    const source = await this.read(before, current)
    if (!source)
      throw new RecurringAmountUnavailableError(
        'Não foi possível consultar a assinatura na Efí agora. Tente de novo.',
      )
    const allowed = permitted(before, known, source)
    if (outcome === 'TEAM_CONFIRMED' ? !allowed.canConfirm : !allowed.canRestore)
      throw new RecurringAmountConflictError(
        outcome === 'TEAM_CONFIRMED'
          ? 'A Efí não cobra o valor novo desta mudança; confira a assinatura na Efí.'
          : 'A Efí não cobra o valor anterior desta mudança; confira a assinatura na Efí.',
      )
    // Releitura depois da chamada externa: a resolução vale sobre o agregado atual.
    const fresh = await this.load(subscriptionId, current)
    const freshChange = find(fresh, input.consumerId, input.key)
    if (
      !freshChange ||
      fresh.providerSubscriptionId !== before.providerSubscriptionId ||
      freshChange.execution?.id !== known.execution?.id
    )
      throw new RecurringAmountConflictError('A execução original mudou durante a conferência.')
    const latest = permitted(fresh, freshChange, source)
    if (outcome === 'TEAM_CONFIRMED' ? !latest.canConfirm : !latest.canRestore)
      throw new RecurringAmountConflictError('A assinatura mudou durante a conferência.')
    current.assertFor(subscriptionId, 'resolve', input)
    const changed = fresh.resolveRecurringAmountByTeam(
      { key: input.key, consumerId: input.consumerId, outcome, actorId, note: input.note },
      this.clock(),
    )
    if (changed) {
      if (fresh.providerSubscriptionId !== before.providerSubscriptionId)
        throw new RecurringAmountConflictError('O vínculo da assinatura na Efí mudou. Recarregue.')
      try {
        await this.query.save(fresh, current)
      } catch (error) {
        if (!(error instanceof ConcurrencyConflictError)) throw error
        throw new RecurringAmountConflictError('A assinatura mudou ao mesmo tempo. Recarregue.')
      }
      this.logger.info('subscription.recurring_amount.team_resolved', {
        subscriptionId,
        key: input.key,
        outcome,
        actorId,
      })
    }
    current.assertCurrent()
    const after = find(fresh, input.consumerId, input.key) ?? known
    return detail(fresh, after, source)
  }

  private async read(
    subscription: SubscriptionAggregate,
    current: CurrentRecurringReviewAuthority,
  ): Promise<ProviderSubscription | null> {
    const providerId = subscription.providerSubscriptionId
    if (!providerId) return null
    try {
      current.assertCurrent()
      const source = await this.gateway.getSubscription(providerId)
      current.assertCurrent()
      return source.providerSubscriptionId === providerId ? source : null
    } catch {
      current.assertCurrent()
      this.logger.warn('subscription.recurring_amount.review_read_failed', {
        subscriptionId: subscription.id,
      })
      return null
    }
  }

  private async load(
    id: string,
    current: CurrentRecurringReviewAuthority,
  ): Promise<SubscriptionAggregate> {
    const subscription = await this.query.findById(id, current)
    if (!subscription) throw new SubscriptionNotFoundError(id)
    return subscription
  }
}

function find(subscription: SubscriptionAggregate, consumerId: string, key: string) {
  return subscription.recurringAmountChanges.find(
    (change) => change.consumerId === consumerId && change.key === key,
  )
}

function inReview(subscription: SubscriptionAggregate): RecurringAmountChange | null {
  return subscription.recurringAmountChanges.find((change) => change.state === 'REVIEW') ?? null
}

/**
 * O que a Efí permite: o valor que ela cobra é o novo ou o anterior, e o agregado ainda espera o
 * anterior (ninguém mudou o valor por outro caminho).
 */
function permitted(
  subscription: SubscriptionAggregate,
  change: RecurringAmountChange,
  source: ProviderSubscription | null,
): { canConfirm: boolean; canRestore: boolean } {
  const observed = source?.configurationSource?.amountInCents
  const open = change.state === 'REVIEW'
  const expectsPrevious = subscription.amount.amountInCents === BigInt(change.fromCents)
  return {
    canConfirm:
      open &&
      expectsPrevious &&
      change.execution?.outcome === 'ACKNOWLEDGED' &&
      observed === BigInt(change.toCents),
    canRestore:
      open &&
      expectsPrevious &&
      change.execution?.outcome === 'NOT_SENT' &&
      observed === BigInt(change.fromCents),
  }
}

function item(
  subscription: SubscriptionAggregate,
  change: RecurringAmountChange,
): RecurringAmountReviewItem {
  return {
    subscriptionId: subscription.id,
    consumerId: change.consumerId,
    key: change.key,
    fromCents: Number(change.fromCents),
    toCents: Number(change.toCents),
    itemName: change.itemName,
    requestedAt: change.requestedAt,
    reviewedAt: change.resolvedAt,
    note: change.note,
    currentCents: Number(subscription.amount.amountInCents),
    subscriptionStatus: subscription.status,
    customerEmail: subscription.customer?.email ?? null,
  }
}

function detail(
  subscription: SubscriptionAggregate,
  change: RecurringAmountChange,
  source: ProviderSubscription | null,
): RecurringAmountReviewDetail {
  const known = new Set(change.knownChargeIds)
  const amount = source?.configurationSource?.amountInCents
  return {
    change: item(subscription, change),
    provider: source
      ? {
          status: source.configurationSource?.status ?? source.status,
          amountCents: amount !== undefined && amount > 0n ? Number(amount) : null,
          nextExecution: source.nextExecution ?? null,
          newCharges: source.charges
            .filter((charge) => !known.has(charge.chargeId))
            .slice(0, 100)
            .map((charge) => ({
              chargeId: charge.chargeId,
              status: charge.status,
              createdAt: charge.createdAt ? charge.createdAt.toISOString() : null,
            })),
        }
      : null,
    ...permitted(subscription, change, source),
  }
}

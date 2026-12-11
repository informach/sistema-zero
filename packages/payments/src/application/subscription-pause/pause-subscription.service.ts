import {
  type FamilyRenewalExecution,
  type FamilyRenewalExecutionResult,
  FamilyRenewalExecutionSchema,
} from '@sistemazero/core/commerce/family-renewal'
import { familyPauseReminderAt, isFamilyPauseReminderDays } from '@sistemazero/core/family-commerce'
import type { SubscriptionMyReadRepository } from '../../domain/ports/subscription-my-read.port'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import {
  FamilyRenewalManagementUnavailableError,
  matchesFamilyRenewalContract,
} from '../../domain/subscription/family-renewal'
import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'
import { SubscriptionNotFoundError } from '../../domain/subscription/subscription.errors'
import type { SubscriptionBillingRepository } from '../../domain/subscription/subscription-billing'
import {
  acceptsPauseReminder,
  SubscriptionPauseUnavailableError,
} from '../../domain/subscription-pause/pause-reminder'
import type { PauseReminderRepository } from '../../domain/subscription-pause/pause-reminder.port'
import type { Logger } from '../../infrastructure/logging/logger'
import {
  type CancelSubscriptionService,
  SubscriptionCancellationPendingError,
} from '../cancel-subscription/cancel-subscription.service'
import {
  type MySubscriptionView,
  type PauseReminderView,
  toPauseReminderView,
} from '../mappers/subscription-view'

const DAY_MS = 86_400_000

/**
 * Pausa mensal pela conta (proposta Família): o MESMO cancelamento pela conta (origem CUSTOMER,
 * escopado pelo e-mail; o acesso segue até o fim pago) e o lembrete em 30 ou 60 dias. O lembrete
 * só é gravado depois que o pedido de cancelamento foi aceito (concluído ou esperando a
 * operadora): sem pedido aceito não há pausa. Nada é reativado sozinho.
 */
export class PauseSubscriptionService {
  constructor(
    private readonly myRead: SubscriptionMyReadRepository,
    private readonly cancellation: Pick<CancelSubscriptionService, 'executeForEmail'>,
    private readonly reminders: Pick<PauseReminderRepository, 'request'>,
    private readonly billing: Pick<SubscriptionBillingRepository, 'readForSubscriptions'>,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
    private readonly family?: {
      subscriptions: Pick<SubscriptionRepository, 'findById'>
      cancellation: Pick<CancelSubscriptionService, 'executeForFamily'>
    },
  ) {}

  /** A intenção compartilhada já contém a confirmação e os destinatários dos avisos. */
  async executeForFamily(
    consumerId: string,
    raw: FamilyRenewalExecution,
  ): Promise<FamilyRenewalExecutionResult> {
    const command = FamilyRenewalExecutionSchema.parse(raw)
    if (!this.family) throw new FamilyRenewalManagementUnavailableError()
    if (!command.reminderDays) throw new ValidationError('Escolha o lembrete em 30 ou 60 dias.')
    const scoped = await this.family.subscriptions.findById(command.target.subscriptionId)
    if (
      !scoped ||
      !matchesFamilyRenewalContract(scoped, consumerId, command.familyId, command.target)
    )
      throw new SubscriptionNotFoundError(command.target.subscriptionId)
    if (!acceptsPauseReminder(scoped)) throw new SubscriptionPauseUnavailableError()
    let result: FamilyRenewalExecutionResult | null = null
    try {
      result = await this.family.cancellation.executeForFamily(consumerId, command)
    } catch (error) {
      if (!(error instanceof SubscriptionCancellationPendingError)) throw error
    }
    await this.schedule(scoped, command.actorId, command.reminderDays)
    if (!result) throw new SubscriptionCancellationPendingError()
    return result
  }

  async executeForEmail(
    email: string,
    id: string,
    actorId: string,
    days: number,
  ): Promise<{ subscription: MySubscriptionView; reminder: PauseReminderView }> {
    if (!isFamilyPauseReminderDays(days))
      throw new ValidationError('Escolha o lembrete em 30 ou 60 dias.')
    const scoped = await this.myRead.findByEmailAndId(email, id)
    if (!scoped) throw new SubscriptionNotFoundError(id)
    if (!acceptsPauseReminder(scoped)) throw new SubscriptionPauseUnavailableError()

    let subscription: MySubscriptionView | null = null
    let pending = false
    try {
      subscription = await this.cancellation.executeForEmail(email, scoped.id, actorId)
    } catch (error) {
      if (!(error instanceof SubscriptionCancellationPendingError)) throw error
      pending = true
    }

    const reminder = await this.schedule(scoped, actorId, days)
    this.logger.info('subscription.pause.requested', {
      subscriptionId: scoped.id,
      consumerId: scoped.consumerId,
      days: reminder.days,
      pending,
    })
    // Esperando a operadora: o lembrete fica gravado e a família vê o aviso do cancelamento.
    if (pending || !subscription) throw new SubscriptionCancellationPendingError()
    const view = toPauseReminderView(reminder)
    if (!view) throw new SubscriptionPauseUnavailableError()
    return {
      subscription: { ...subscription, pause: { available: false, reminder: view } },
      reminder: view,
    }
  }

  private async schedule(scoped: SubscriptionAggregate, actorId: string, days: 30 | 60) {
    const now = this.clock()
    const paidEndsAt =
      (await this.billing.readForSubscriptions([scoped.id], now)).get(scoped.id)?.paidPeriod
        ?.endsAt ?? null
    const remindAt = new Date(
      familyPauseReminderAt({ paidEndsAt, requestedAt: now.toISOString(), days }),
    )
    return this.reminders.request({
      subscriptionId: scoped.id,
      consumerId: scoped.consumerId,
      actorId,
      days,
      pausedFrom: new Date(remindAt.getTime() - days * DAY_MS),
      remindAt,
      now,
    })
  }
}

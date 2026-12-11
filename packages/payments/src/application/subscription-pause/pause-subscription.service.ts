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
  FamilyRenewalManagementRequiredError,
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

const DAY_MS = 86_400_000

/**
 * Pausa mensal: a intenção confirmada do contrato usa o executor canônico e agenda
 * o lembrete de30/60 dias após o período pago, sem reativação automática.
 */
export class PauseSubscriptionService {
  constructor(
    private readonly subscriptions: Pick<SubscriptionRepository, 'findById'>,
    private readonly cancellation: Pick<CancelSubscriptionService, 'executeForFamily'>,
    private readonly reminders: Pick<PauseReminderRepository, 'request'>,
    private readonly billing: Pick<SubscriptionBillingRepository, 'readForSubscriptions'>,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
    private readonly myRead?: Pick<SubscriptionMyReadRepository, 'findByEmailAndId'>,
  ) {}

  /** A intenção compartilhada já contém a confirmação e os destinatários dos avisos. */
  async executeForFamily(
    consumerId: string,
    raw: FamilyRenewalExecution,
  ): Promise<FamilyRenewalExecutionResult> {
    const command = FamilyRenewalExecutionSchema.parse(raw)
    if (!command.reminderDays) throw new ValidationError('Escolha o lembrete em 30 ou 60 dias.')
    const scoped = await this.subscriptions.findById(command.target.subscriptionId)
    if (
      !scoped ||
      !matchesFamilyRenewalContract(scoped, consumerId, command.familyId, command.target)
    )
      throw new SubscriptionNotFoundError(command.target.subscriptionId)
    if (!acceptsPauseReminder(scoped)) throw new SubscriptionPauseUnavailableError()
    let result: FamilyRenewalExecutionResult | null = null
    try {
      result = await this.cancellation.executeForFamily(consumerId, command)
    } catch (error) {
      if (!(error instanceof SubscriptionCancellationPendingError)) throw error
    }
    await this.schedule(scoped, command.actorId, command.reminderDays)
    this.logger.info('subscription.pause.requested', {
      subscriptionId: scoped.id,
      actorId: command.actorId,
      days: command.reminderDays,
      pending: !result,
    })
    if (!result) throw new SubscriptionCancellationPendingError()
    return result
  }

  /** Compatibilidade para abas antigas: confere a posse, sem iniciar efeito financeiro. */
  async executeForEmail(email: string, id: string, _actorId: string, days: number): Promise<never> {
    if (!isFamilyPauseReminderDays(days))
      throw new ValidationError('Escolha o lembrete em 30 ou 60 dias.')
    const scoped = await this.myRead?.findByEmailAndId(email, id)
    if (!scoped) throw new SubscriptionNotFoundError(id)
    if (!acceptsPauseReminder(scoped)) throw new SubscriptionPauseUnavailableError()
    throw new FamilyRenewalManagementRequiredError()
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

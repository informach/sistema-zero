import {
  type FamilyPauseReminderDays,
  familyPauseReminderAt,
  isFamilyPauseReminderDays,
} from '@sistemazero/core/family-commerce'
import type { FamilySubscriptionReadRepository } from '../../domain/family-billing/family-billing'
import type { SubscriptionMyReadRepository } from '../../domain/ports/subscription-my-read.port'
import { ValidationError } from '../../domain/shared/errors'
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
    private readonly cancellation: Pick<CancelSubscriptionService, 'executeForEmail'> &
      Partial<Pick<CancelSubscriptionService, 'executeForFamily'>>,
    private readonly reminders: Pick<PauseReminderRepository, 'request'>,
    private readonly billing: Pick<SubscriptionBillingRepository, 'readForSubscriptions'>,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
    /** Leitura escopada pela família do Auth — exigida SÓ pelo `executeForFamily` (lote 6). */
    private readonly familyRead?: Pick<FamilySubscriptionReadRepository, 'findByFamilyAndId'>,
  ) {}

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
    return this.pause(scoped, actorId, days, () =>
      this.cancellation.executeForEmail(email, scoped.id, actorId),
    )
  }

  /**
   * A mesma pausa pela família (Mesa da família, lote 6): qualquer adulto atual, a família vinda
   * do Auth, só a assinatura do pedido familiar DESTA família (senão 404). O lembrete e o
   * cancelamento guardam a conta real do adulto que pediu.
   */
  async executeForFamily(
    familyId: string,
    id: string,
    actorAccountId: string,
    days: number,
  ): Promise<{ subscription: MySubscriptionView; reminder: PauseReminderView }> {
    if (!isFamilyPauseReminderDays(days))
      throw new ValidationError('Escolha o lembrete em 30 ou 60 dias.')
    const cancelForFamily = this.cancellation.executeForFamily
    if (!this.familyRead || !cancelForFamily)
      throw new Error('executeForFamily exige a leitura da família')
    const scoped = await this.familyRead.findByFamilyAndId(familyId, id)
    if (!scoped) throw new SubscriptionNotFoundError(id)
    return this.pause(scoped, actorAccountId, days, () =>
      cancelForFamily.call(this.cancellation, familyId, scoped.id, actorAccountId),
    )
  }

  private async pause(
    scoped: SubscriptionAggregate,
    actorId: string,
    days: FamilyPauseReminderDays,
    cancel: () => Promise<MySubscriptionView>,
  ): Promise<{ subscription: MySubscriptionView; reminder: PauseReminderView }> {
    if (!acceptsPauseReminder(scoped)) throw new SubscriptionPauseUnavailableError()

    let subscription: MySubscriptionView | null = null
    let pending = false
    try {
      subscription = await cancel()
    } catch (error) {
      if (!(error instanceof SubscriptionCancellationPendingError)) throw error
      pending = true
    }

    const now = this.clock()
    const paidEndsAt =
      (await this.billing.readForSubscriptions([scoped.id], now)).get(scoped.id)?.paidPeriod
        ?.endsAt ?? null
    const remindAt = new Date(
      familyPauseReminderAt({ paidEndsAt, requestedAt: now.toISOString(), days }),
    )
    const reminder = await this.reminders.request({
      subscriptionId: scoped.id,
      consumerId: scoped.consumerId,
      actorId,
      days,
      pausedFrom: new Date(remindAt.getTime() - days * DAY_MS),
      remindAt,
      now,
    })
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
}

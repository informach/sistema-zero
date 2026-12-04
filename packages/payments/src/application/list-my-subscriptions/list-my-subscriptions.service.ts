import type { SubscriptionMyReadRepository } from '../../domain/ports/subscription-my-read.port'
import {
  emptySubscriptionBilling,
  type SubscriptionBillingRepository,
} from '../../domain/subscription/subscription-billing'
import type { SubscriptionOperationRepository } from '../../domain/subscription/subscription-operation'
import type { PauseReminderRepository } from '../../domain/subscription-pause/pause-reminder.port'
import {
  type MySubscriptionView,
  pendingOperationView,
  toMySubscriptionView,
  toPauseReminderView,
} from '../mappers/subscription-view'

/** "Minhas assinaturas" (self-service): escopado pelo e-mail das claims. */
export class ListMySubscriptionsService {
  constructor(
    private readonly subscriptions: SubscriptionMyReadRepository,
    private readonly operations: SubscriptionOperationRepository,
    private readonly billing: SubscriptionBillingRepository,
    private readonly clock: () => Date = () => new Date(),
    /** Lembretes da pausa (proposta Família); ausente = nenhum lembrete mostrado. */
    private readonly pauseReminders?: Pick<PauseReminderRepository, 'listForSubscriptions'>,
  ) {}

  async execute(email: string): Promise<{ items: MySubscriptionView[] }> {
    const items = await this.subscriptions.listByEmail(email)
    const operations = await this.operations.listActiveForSubscriptions(
      items.map((item) => item.id),
      this.clock(),
    )
    const pending = new Map(operations.map((operation) => [operation.subscriptionId, operation]))
    const billing = await this.billing.readForSubscriptions(
      items.map((item) => item.id),
      this.clock(),
    )
    const reminders = new Map(
      ((await this.pauseReminders?.listForSubscriptions(items.map((item) => item.id))) ?? []).map(
        (reminder) => [reminder.subscriptionId, reminder],
      ),
    )
    return {
      items: items.map((subscription) => {
        const view = toMySubscriptionView(subscription)
        return {
          ...view,
          pendingOperation: pendingOperationView(pending.get(subscription.id) ?? null),
          billing: billing.get(subscription.id) ?? emptySubscriptionBilling(),
          pause: {
            ...view.pause,
            reminder: toPauseReminderView(reminders.get(subscription.id) ?? null),
          },
        }
      }),
    }
  }
}

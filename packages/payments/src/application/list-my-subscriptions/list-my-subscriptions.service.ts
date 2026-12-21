import type { FamilySubscriptionReadRepository } from '../../domain/family-billing/family-billing'
import type { SubscriptionMyReadRepository } from '../../domain/ports/subscription-my-read.port'
import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'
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
    /** Assinaturas do pacote pela família do Auth (Mesa da família, lote 6). */
    private readonly familyRead?: Pick<FamilySubscriptionReadRepository, 'listByFamily'>,
  ) {}

  async execute(email: string): Promise<{ items: MySubscriptionView[] }> {
    return this.views(await this.subscriptions.listByEmail(email))
  }

  /** As assinaturas do pedido familiar da família (a família vem do Auth, nunca do pedido). */
  async executeForFamily(familyId: string): Promise<{
    items: Array<MySubscriptionView & { customerEmail: string | null; customerName: string | null }>
  }> {
    if (!this.familyRead) throw new Error('executeForFamily exige a leitura da família')
    const subscriptions = await this.familyRead.listByFamily(familyId)
    const { items } = await this.views(subscriptions)
    const byId = new Map(subscriptions.map((subscription) => [subscription.id, subscription]))
    return {
      items: items.map((item) => ({
        ...item,
        customerEmail: byId.get(item.id)?.customer?.email ?? null,
        customerName: byId.get(item.id)?.customer?.name ?? null,
      })),
    }
  }

  private async views(items: SubscriptionAggregate[]): Promise<{ items: MySubscriptionView[] }> {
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

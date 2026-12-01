import type {
  ProviderNotificationRecheck,
  ProviderNotificationRecheckReceipt,
  ProviderOperationsPage,
  ProviderOperationsQuery,
} from '@sistemazero/core/billing'

export interface ProviderOperationsRepository {
  list(query: ProviderOperationsQuery): Promise<ProviderOperationsPage>
  requestNotificationRecheck(
    input: ProviderNotificationRecheck & { receiptId: string; actorId: string },
  ): Promise<ProviderNotificationRecheckReceipt>
}

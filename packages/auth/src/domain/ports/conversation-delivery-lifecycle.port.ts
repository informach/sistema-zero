import type {
  ConversationDeliveryLifecycle,
  ConversationDeliveryLifecycleRequest,
} from '@sistemazero/core/learning-identity'

export interface ConversationDeliveryLifecycleRepository {
  read(request: ConversationDeliveryLifecycleRequest): Promise<ConversationDeliveryLifecycle>
}

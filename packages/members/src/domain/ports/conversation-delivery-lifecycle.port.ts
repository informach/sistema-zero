import type {
  ConversationDeliveryLifecycle,
  ConversationDeliveryLifecycleRequest,
} from '@sistemazero/core/learning-identity'

/** Factual source only; a worker must independently validate its actual persisted accepted delivery. */
export interface ConversationDeliveryLifecycleSource {
  read(request: ConversationDeliveryLifecycleRequest): Promise<ConversationDeliveryLifecycle>
}

import {
  type ConversationDeliveryLifecycleRequest,
  ConversationDeliveryLifecycleRequestSchema,
} from '@sistemazero/core/learning-identity'
import type { ConversationDeliveryLifecycleRepository } from '../../domain/ports/conversation-delivery-lifecycle.port'

export class ReadConversationDeliveryLifecycleService {
  constructor(private readonly repository: ConversationDeliveryLifecycleRepository) {}
  execute(input: ConversationDeliveryLifecycleRequest) {
    return this.repository.read(ConversationDeliveryLifecycleRequestSchema.parse(input))
  }
}

import { DomainError } from '@sistemazero/core/errors'

export class ConversationDeliveryLifecycleUnavailableError extends DomainError {
  readonly code = 'CONVERSATION_DELIVERY_LIFECYCLE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o estado atual dos destinatários. Tente novamente.')
  }
}

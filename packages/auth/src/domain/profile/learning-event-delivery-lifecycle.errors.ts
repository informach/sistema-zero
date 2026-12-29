import { DomainError } from '@sistemazero/core/errors'

export class LearningEventDeliveryLifecycleUnavailableError extends DomainError {
  readonly code = 'LEARNING_EVENT_DELIVERY_LIFECYCLE_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o estado atual do sujeito de aprendizagem.')
  }
}

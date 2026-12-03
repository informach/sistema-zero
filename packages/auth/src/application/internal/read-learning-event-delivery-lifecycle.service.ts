import {
  type LearningEventDeliveryLifecycleRequest,
  LearningEventDeliveryLifecycleRequestSchema,
} from '@sistemazero/core/learning-identity'
import type { LearningEventDeliveryLifecycleRepository } from '../../domain/ports/learning-event-delivery-lifecycle.port'

export class ReadLearningEventDeliveryLifecycleService {
  constructor(private readonly repository: LearningEventDeliveryLifecycleRepository) {}
  execute(input: LearningEventDeliveryLifecycleRequest) {
    return this.repository.read(LearningEventDeliveryLifecycleRequestSchema.parse(input))
  }
}

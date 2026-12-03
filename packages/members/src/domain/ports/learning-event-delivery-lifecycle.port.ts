import type {
  LearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleRequest,
} from '@sistemazero/core/learning-identity'

/** O consumidor deve conferir seu próprio recibo aceito antes de qualquer efeito de job. */
export interface LearningEventDeliveryLifecycleSource {
  read(request: LearningEventDeliveryLifecycleRequest): Promise<LearningEventDeliveryLifecycle>
}

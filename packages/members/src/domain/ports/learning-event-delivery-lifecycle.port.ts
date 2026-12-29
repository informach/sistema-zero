import type {
  LearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleRequest,
} from '@sistemazero/core/learning-identity'

/** O consumidor deve conferir seu próprio recibo aceito antes de qualquer efeito de job. */
export type InternalDeliveryReadWindow = Readonly<{ deadline: number; clock?: () => Date }>
export interface LearningEventDeliveryLifecycleSource {
  read(
    request: LearningEventDeliveryLifecycleRequest,
    window?: InternalDeliveryReadWindow,
  ): Promise<LearningEventDeliveryLifecycle>
}

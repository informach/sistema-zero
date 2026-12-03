import type {
  LearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleRequest,
} from '@sistemazero/core/learning-identity'

/** Fatos atuais; não confirma recibo remoto, direito comercial nem existência de job. */
export interface LearningEventDeliveryLifecycleRepository {
  read(request: LearningEventDeliveryLifecycleRequest): Promise<LearningEventDeliveryLifecycle>
}

import type {
  GalleryDeliveryInput,
  GalleryDeliveryPlan,
  PintaLessonDeliveryInput,
  PintaLessonDeliveryPlan,
} from '@sistemazero/core/learning'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { LearningExecutionRequest } from './learning-execution.service'

type GalleryInput = GalleryDeliveryInput & { messageSpoken?: boolean }
type GalleryReceipt = Extract<GalleryDeliveryPlan, { completed: true }>['result']
type PintaReceipt = Extract<PintaLessonDeliveryPlan, { completed: true }>['result']
export interface LearningGalleryExecution {
  prepare(
    request: LearningExecutionRequest,
    lessonId: string,
    blockId: string,
    input: GalleryInput,
    options?: { signal?: AbortSignal },
  ): Promise<GalleryDeliveryPlan>
  commit(
    actor: LearningDeliveryActor,
    lessonId: string,
    blockId: string,
    input: GalleryInput,
    project: unknown,
    options: { signal?: AbortSignal; copyGeneration: string },
  ): Promise<GalleryReceipt>
}
export interface LearningPintaDeliveryExecution {
  prepare(
    request: LearningExecutionRequest,
    lessonId: string,
    blockId: string,
    input: PintaLessonDeliveryInput,
    options?: { signal?: AbortSignal },
  ): Promise<PintaLessonDeliveryPlan>
  commit(
    actor: LearningDeliveryActor,
    lessonId: string,
    blockId: string,
    input: PintaLessonDeliveryInput,
    source: unknown,
    options: { signal?: AbortSignal; copyGeneration: string },
  ): Promise<PintaReceipt>
}

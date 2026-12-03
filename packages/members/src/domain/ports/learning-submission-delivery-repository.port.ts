import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { SubmissionBlockKind } from '../course/lesson-block'
import type { LearningLessonPublication } from '../learning/lesson-publication'
import type {
  LearningSubmissionReceipt,
  SaveLearningSubmission,
} from './learning-submission-repository.port'

export interface LearningSubmissionDeliveryCommand extends SaveLearningSubmission {
  kind: SubmissionBlockKind
}

/** Entrega pública confirma também a conversa, na mesma transação. */
export interface LearningSubmissionDeliveryRepository {
  lookup(
    context: LearningStorageContext,
    query: Pick<LearningSubmissionDeliveryCommand, 'id' | 'lessonId' | 'blockId' | 'revision'> & {
      kind?: LearningSubmissionDeliveryCommand['kind']
    },
  ): Promise<{ command: LearningSubmissionDeliveryCommand; submittedAt: Date } | null>
  findReceipt(
    context: LearningStorageContext,
    command: LearningSubmissionDeliveryCommand,
  ): Promise<LearningSubmissionReceipt | null>
  deliver(
    context: LearningStorageContext,
    command: LearningSubmissionDeliveryCommand,
    publication: LearningLessonPublication,
  ): Promise<LearningSubmissionReceipt>
}

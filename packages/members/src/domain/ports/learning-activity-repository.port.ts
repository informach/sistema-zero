import type {
  LearningAttemptView,
  LearningBlockProgress,
  LessonEvidence,
  LessonLearningProgress,
} from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'

export interface SaveLearningActivityProgress {
  lessonId: string
  progress: LearningBlockProgress
  expectedExperienceSequence?: number | null
}
export interface RecordLearningMaterialDownload {
  lessonId: string
  blockId: string
  revision: string
  itemId: string
  at: Date
}

/** Native learning state; current commercial actor is resolved separately by application services. */
export interface LearningActivityRepository {
  read(context: LearningStorageContext, lessonId: string): Promise<LessonLearningProgress>
  navigate(
    context: LearningStorageContext,
    lessonId: string,
    sectionId: string,
    opening: boolean,
  ): Promise<void>
  save(
    context: LearningStorageContext,
    input: SaveLearningActivityProgress,
  ): Promise<LearningBlockProgress>
  download(
    context: LearningStorageContext,
    input: RecordLearningMaterialDownload,
  ): Promise<LearningBlockProgress>
  findAttempt(
    context: LearningStorageContext,
    lessonId: string,
    id: string,
  ): Promise<LearningAttemptView | null>
  attempt(
    context: LearningStorageContext,
    lessonId: string,
    attempt: LearningAttemptView,
  ): Promise<LearningBlockProgress>
  attempts(context: LearningStorageContext, lessonId: string): Promise<LearningAttemptView[]>
  evidence(
    context: LearningStorageContext,
    lessonId: string,
    beforeId?: string,
  ): Promise<LessonEvidence[]>
  findEvidence(
    context: LearningStorageContext,
    lessonId: string,
    id: string,
  ): Promise<LessonEvidence | null>
}

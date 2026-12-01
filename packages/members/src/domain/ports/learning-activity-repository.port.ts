import type {
  LearningAttemptView,
  LearningBlockProgress,
  LessonEvidence,
  LessonLearningProgress,
} from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { LearningLessonPublication } from '../learning/lesson-publication'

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
    publication: LearningLessonPublication,
  ): Promise<void>
  save(
    context: LearningStorageContext,
    input: SaveLearningActivityProgress,
    publication: LearningLessonPublication,
  ): Promise<LearningBlockProgress>
  download(
    context: LearningStorageContext,
    input: RecordLearningMaterialDownload,
    publication: LearningLessonPublication,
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
    publication: LearningLessonPublication,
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

import type { LessonEvidence, SectionProgressRecord } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { LearningLessonPublication } from '../learning/lesson-publication'
import type { AwardResult } from './gamification-repository.port'

export interface SaveLearningSectionProgress {
  lessonId: string
  structureRevision: string
  records: SectionProgressRecord[]
  blockRevisions: { id: string; revision: string }[]
  evidence?: LessonEvidence
}

/** Subject/provenance comes only from current Auth scope, never a caller-supplied owner ID. */
export interface LearningSectionProgressRepository {
  read(context: LearningStorageContext, lessonId: string): Promise<SectionProgressRecord[]>
  save(
    context: LearningStorageContext,
    input: SaveLearningSectionProgress,
    publication: LearningLessonPublication,
  ): Promise<AwardResult | null>
}

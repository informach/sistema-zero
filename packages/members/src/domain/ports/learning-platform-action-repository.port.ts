import type { PlatformActionResult } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { LearningLessonPublication } from '../learning/lesson-publication'

export interface LearningPlatformActionRequest {
  id: string
  lessonId: string
  sectionId: string
  structureRevision: string
}

export interface SaveLearningPlatformAction extends LearningPlatformActionRequest {
  sectionRevision: string
  blockRevisions: { id: string; revision: string }[]
  result: PlatformActionResult
}

export interface LearningPlatformActionReceipt {
  state: 'recorded' | 'replayed'
  result: PlatformActionResult
  createdAt: string
}

export interface LearningPlatformActionRepository {
  find(
    context: LearningStorageContext,
    request: LearningPlatformActionRequest,
  ): Promise<LearningPlatformActionReceipt | null>
  save(
    context: LearningStorageContext,
    command: SaveLearningPlatformAction,
    publication: LearningLessonPublication,
  ): Promise<LearningPlatformActionReceipt>
}

import type { ArtSlotImportMode } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { CourseAudience } from '../course/course'
import type { LearningLessonPublication } from '../learning/lesson-publication'

export interface LearningLessonAssetsQuery {
  lessonId: string
  blockId: string
  publication: LearningLessonPublication
}

export interface LearningArtSlotsView {
  slots: {
    name: string
    mode: ArtSlotImportMode
    replaces: string | null
    assetKind: 'image' | 'model3d' | null
    asset: unknown | null
  }[]
}
export interface LearningShowcasePayloadView {
  eligible: boolean
  title: string
  summary: string
  defaultCoverUrl: string | null
  chain: string | null
  courseId: string
  audience: CourseAudience
}

/** O chamador qualifica licença e parte; cada leitura mantém namespace, origem e catálogo no mesmo snapshot. */
export interface LearningLessonAssetsReader {
  carryover(
    context: LearningStorageContext,
    query: LearningLessonAssetsQuery,
    kind: 'studio' | 'pinta',
  ): Promise<{ project: unknown | null }>
  artSlots(
    context: LearningStorageContext,
    query: LearningLessonAssetsQuery,
  ): Promise<LearningArtSlotsView>
  showcase(
    context: LearningStorageContext,
    query: LearningLessonAssetsQuery,
  ): Promise<LearningShowcasePayloadView>
}

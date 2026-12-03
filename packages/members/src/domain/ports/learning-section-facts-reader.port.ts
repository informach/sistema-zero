import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { LessonWithContent } from '../course/course'
import type { LearningLessonPublication } from '../learning/lesson-publication'
import type { CalculateSectionProgressInput } from '../learning/section-progress-calculation'
import type { LearningLessonState } from './learning-lesson-state-repository.port'

export type LearningSectionFacts = Omit<
  CalculateSectionProgressInput,
  'lesson' | 'now' | 'settle'
> & { publication: LearningLessonPublication; lessonState: LearningLessonState }

export interface LearningSectionFactsReader {
  /** Lesson is loaded and authorized by the server, never accepted as client content. */
  read(context: LearningStorageContext, lesson: LessonWithContent): Promise<LearningSectionFacts>
}

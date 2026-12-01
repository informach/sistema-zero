import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { LessonWithContent } from '../course/course'
import type { LearningLessonPublication } from '../learning/lesson-publication'
import type { CalculateSectionProgressInput } from '../learning/section-progress-calculation'

export type LearningSectionFacts = Omit<
  CalculateSectionProgressInput,
  'lesson' | 'now' | 'settle'
> & { publication: LearningLessonPublication }

export interface LearningSectionFactsReader {
  /** Lesson is loaded and authorized by the server, never accepted as client content. */
  read(context: LearningStorageContext, lesson: LessonWithContent): Promise<LearningSectionFacts>
}

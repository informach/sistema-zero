import type { FamilyInterestMap } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { LessonWithContent } from '../course/course'
import type { LearningLessonPublication } from '../learning/lesson-publication'
import type { CalculateSectionProgressInput } from '../learning/section-progress-calculation'
import type { LearningLessonState } from './learning-lesson-state-repository.port'

export type LearningSectionFacts = Omit<
  CalculateSectionProgressInput,
  'lesson' | 'now' | 'settle'
> & {
  publication: LearningLessonPublication
  lessonState: LearningLessonState
  /**
   * Os temas do Conheça a aula que o dono já fez em QUALQUER aula (11/12/2026). Só é lido quando a
   * aula tem o bloco; não entra no cálculo da progressão (o bloco nunca trava).
   */
  conhecaFeitos?: readonly string[]
  familyInterests?: FamilyInterestMap
}

export interface LearningSectionFactsReader {
  /** Lesson is loaded and authorized by the server, never accepted as client content. */
  read(context: LearningStorageContext, lesson: LessonWithContent): Promise<LearningSectionFacts>
}

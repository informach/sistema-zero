import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { LearningLessonPublication } from '../learning/lesson-publication'
import type { AwardResult } from './gamification-repository.port'

export interface LearningLessonCompletion {
  releasedTools?: string[]
  firstCompletion: boolean
  unitCompleted: boolean
  award: AwardResult | null
}

export interface LearningLessonState {
  completedAt: Date | null
  positionSeconds: number | null
}

/** Estado da aula; a aplicação autoriza acesso e critérios, a persistência une conclusão e prêmio. */
export interface LearningLessonStateRepository {
  read(context: LearningStorageContext, lessonId: string): Promise<LearningLessonState>
  /** Só o primeiro efeito marca firstCompletion; o replay conserva data e não duplica prêmio. */
  complete(
    context: LearningStorageContext,
    lessonId: string,
    publication: LearningLessonPublication,
  ): Promise<LearningLessonCompletion>
  savePosition(
    context: LearningStorageContext,
    lessonId: string,
    positionSeconds: number,
    publication: LearningLessonPublication,
  ): Promise<Date>
}

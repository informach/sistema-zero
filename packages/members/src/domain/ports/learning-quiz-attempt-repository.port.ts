import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { QuizAnswers, QuizAttemptSummary } from '../course/quiz'
import type { LearningLessonPublication } from '../learning/lesson-publication'
import type { AwardResult } from './gamification-repository.port'

/** Grade and retry policy are computed by the application from the server lesson. */
export interface SaveLearningQuizAttempt {
  id: string
  lessonId: string
  blockId: string
  revision: string
  score: number
  passed: boolean
  answers: QuizAnswers
  /** "Explique em uma frase": guardada com a tentativa, fora da nota. */
  explanation?: string
  cooldownMs: number
}

export interface LearningQuizAttemptReceipt {
  state: 'recorded' | 'replayed' | 'cooldown'
  summary: QuizAttemptSummary
  award: AwardResult | null
}

export interface LearningQuizAttemptRepository {
  save(
    context: LearningStorageContext,
    input: SaveLearningQuizAttempt,
    publication: LearningLessonPublication,
  ): Promise<LearningQuizAttemptReceipt>
  summarize(
    context: LearningStorageContext,
    lessonId: string,
  ): Promise<Map<string, QuizAttemptSummary>>
}

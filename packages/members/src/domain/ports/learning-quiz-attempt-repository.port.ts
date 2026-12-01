import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { QuizAnswers, QuizAttemptSummary } from '../course/quiz'

/** Grade and retry policy are computed by the application from the server lesson. */
export interface SaveLearningQuizAttempt {
  id: string
  lessonId: string
  blockId: string
  revision: string
  score: number
  passed: boolean
  answers: QuizAnswers
  cooldownMs: number
}

export interface LearningQuizAttemptReceipt {
  state: 'recorded' | 'replayed' | 'cooldown'
  summary: QuizAttemptSummary
}

export interface LearningQuizAttemptRepository {
  save(
    context: LearningStorageContext,
    input: SaveLearningQuizAttempt,
  ): Promise<LearningQuizAttemptReceipt>
  summarize(
    context: LearningStorageContext,
    lessonId: string,
  ): Promise<Map<string, QuizAttemptSummary>>
}

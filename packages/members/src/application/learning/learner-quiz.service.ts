import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import type { LessonWithContent } from '../../domain/course/course'
import { QuizBlockNotFoundError, QuizCooldownError } from '../../domain/course/course.errors'
import { hasComingSoonBlock } from '../../domain/course/lesson-block'
import {
  computeRetryAvailableAt,
  gradeQuizAttempt,
  QUIZ_RETRY_COOLDOWN_MS,
  type QuizAnswers,
} from '../../domain/course/quiz'
import { gradeQuizPrediction } from '../../domain/course/quiz-prediction'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import type { LearningQuizAttemptRepository } from '../../domain/ports/learning-quiz-attempt-repository.port'
import type { LearnerSectionProgressionService } from './learner-section-progression.service'

export interface CheckLearnerQuiz {
  id: string
  revision: string
  answers: QuizAnswers
  questionId?: string
  /** "Explique em uma frase" (até 600 caracteres; vazia não vai). */
  explanation?: string
}

/** Correção do servidor e uma janela concreta; tentativa e prêmio compartilham a transação. */
export class LearnerQuizService {
  constructor(
    private readonly deps: {
      attempts: LearningQuizAttemptRepository
      sections: LearnerSectionProgressionService
      clock: () => Date
    },
  ) {}

  async check(
    input: LearningStorageContext,
    lessonInput: LessonWithContent,
    blockInput: string,
    commandInput: CheckLearnerQuiz,
  ) {
    const context = LearningStorageContextSchema.parse(input),
      lesson = structuredClone(lessonInput),
      blockId = IdentityUuidSchema.parse(blockInput),
      command = { ...structuredClone(commandInput), id: IdentityUuidSchema.parse(commandInput.id) }
    if (hasComingSoonBlock(lesson.blocks)) throw new QuizBlockNotFoundError()
    const { facts } = await this.deps.sections.assertBlock(context, lesson, blockId)
    const block = lesson.blocks.find((item) => item.id === blockId)
    if (block?.content.kind !== 'quiz') throw new QuizBlockNotFoundError()
    if (block.contentRevision !== command.revision) throw new LearningConflictError()
    if (command.questionId !== undefined)
      return {
        ...gradeQuizPrediction(block.content, command.answers, command.questionId),
        attemptsCount: 0,
        retryAvailableAt: null,
        state: 'observation' as const,
      }
    const formative =
      !facts.structure.legacyLayout &&
      facts.structure.sections.some((section) => section.completion?.blockIds.includes(blockId))
    const grade = gradeQuizAttempt(block.content, command.answers)
    // The repository checks accepted nonce BEFORE cooldown under the same subject/block locks.
    const receipt = await this.deps.attempts.save(
      context,
      {
        id: command.id,
        lessonId: lesson.id,
        blockId,
        revision: command.revision,
        score: grade.score,
        passed: grade.passed,
        answers: command.answers,
        ...(command.explanation?.trim()
          ? { explanation: command.explanation.trim().slice(0, 600) }
          : {}),
        cooldownMs: formative ? 0 : QUIZ_RETRY_COOLDOWN_MS,
      },
      facts.publication,
    )
    const now = this.deps.clock()
    if (receipt.state === 'cooldown')
      throw new QuizCooldownError(
        computeRetryAvailableAt(receipt.summary, now) ??
          new Date(now.getTime() + QUIZ_RETRY_COOLDOWN_MS),
      )
    return {
      ...grade,
      award: receipt.award,
      state: receipt.state,
      attemptsCount: receipt.summary.attemptsCount,
      retryAvailableAt: formative
        ? null
        : (computeRetryAvailableAt(receipt.summary, now)?.toISOString() ?? null),
      sectionProgress: await this.deps.sections.read(context, lesson),
    }
  }
}

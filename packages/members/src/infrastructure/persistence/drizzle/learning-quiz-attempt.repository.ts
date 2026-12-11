import { ValidationError } from '@sistemazero/core/errors'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import { QuizBlockNotFoundError } from '../../../domain/course/course.errors'
import { quizPassedEvents } from '../../../domain/gamification/learning-awards'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import {
  type LearningLessonPublication,
  LearningLessonPublicationSchema,
} from '../../../domain/learning/lesson-publication'
import type {
  LearningQuizAttemptReceipt,
  LearningQuizAttemptRepository,
  SaveLearningQuizAttempt,
} from '../../../domain/ports/learning-quiz-attempt-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import type { Database } from './db'
import { awardLearningEvents } from './learning-award'
import {
  assertLearningLessonPublication,
  withLearningLessonRead,
  withLearningLessonWrite,
} from './learning-lesson-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import { readQuizSummaries, saveQuizAttempt } from './quiz-attempt-store'
import { lessonBlocks, lessonEvidence, quizAttempts } from './schema'

export class DrizzleLearningQuizAttemptRepository implements LearningQuizAttemptRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async summarize(context: LearningStorageContext, lessonId: string) {
    return withLearningLessonRead(this.db, context, lessonId, this.clock, (tx, owner) =>
      readQuizSummaries(tx, owner, { kind: 'lesson', lessonId }),
    )
  }

  async save(
    context: LearningStorageContext,
    input: SaveLearningQuizAttempt,
    publication: LearningLessonPublication,
  ): Promise<LearningQuizAttemptReceipt> {
    const command = structuredClone(input),
      expected = LearningLessonPublicationSchema.parse(publication)
    if (
      !Number.isInteger(command.score) ||
      command.score < 0 ||
      command.score > 100 ||
      !Number.isSafeInteger(command.cooldownMs) ||
      command.cooldownMs < 0
    )
      throw new ValidationError('A nota ou a política de repetição do quiz é inválida.')
    return withPrivateLearningStorage(() =>
      withLearningLessonWrite(
        this.db,
        context,
        command.lessonId,
        this.clock,
        async (tx, owner, at, course, identity) => {
          const [block] = await tx
            .select()
            .from(lessonBlocks)
            .where(
              and(
                eq(lessonBlocks.id, command.blockId),
                eq(lessonBlocks.lessonId, command.lessonId),
              ),
            )
            .for('share')
          if (!block || block.archivedAt || block.kind !== 'quiz' || block.content.kind !== 'quiz')
            throw new QuizBlockNotFoundError()
          if (block.contentRevision !== command.revision) throw new LearningConflictError()
          await assertLearningLessonPublication(tx, command.lessonId, course, expected)
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`${owner.userId}:${command.blockId}`}, 0))`,
          )
          const [existing] = await tx
            .select()
            .from(quizAttempts)
            .where(eq(quizAttempts.id, command.id))
          const [evidence] = await tx
            .select()
            .from(lessonEvidence)
            .where(eq(lessonEvidence.id, command.id))
          let state: LearningQuizAttemptReceipt['state']
          if (existing || evidence) {
            if (
              !existing ||
              !evidence ||
              existing.userId !== owner.userId ||
              existing.subjectKind !== owner.subjectKind ||
              existing.lessonId !== command.lessonId ||
              existing.blockId !== command.blockId ||
              existing.score !== command.score ||
              existing.passed !== command.passed ||
              stableJson(existing.answers) !== stableJson(command.answers) ||
              evidence.userId !== owner.userId ||
              evidence.subjectKind !== owner.subjectKind ||
              evidence.accountId !== owner.accountId ||
              evidence.lessonId !== command.lessonId ||
              evidence.blockId !== command.blockId ||
              evidence.kind !== 'quiz' ||
              evidence.revision !== command.revision
            )
              throw new LearningConflictError()
            state = 'replayed'
          } else {
            const recorded = await saveQuizAttempt(
              tx,
              {
                id: command.id,
                userId: owner.userId,
                subjectKind: owner.subjectKind,
                accountId: owner.accountId,
                lessonId: command.lessonId,
                courseId: course.id,
                blockId: command.blockId,
                score: command.score,
                passed: command.passed,
                answers: command.answers,
                explanation: command.explanation ?? null,
                createdAt: at,
              },
              { cooldownMs: command.cooldownMs, revision: command.revision },
            )
            state = recorded ? 'recorded' : 'cooldown'
          }
          const summary = (
            await readQuizSummaries(tx, owner, {
              kind: 'lesson',
              lessonId: command.lessonId,
            })
          ).get(command.blockId)
          if (!summary) throw new LearningConflictError()
          const award =
            state !== 'cooldown' && command.passed && course.learner !== 'parents'
              ? await awardLearningEvents(
                  tx,
                  identity,
                  quizPassedEvents({ blockId: command.blockId, score: command.score }),
                  at,
                )
              : null
          return { state, summary, award }
        },
      ),
    )
  }
}

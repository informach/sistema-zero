import { desc, eq, sql } from 'drizzle-orm'
import type { QuizAttemptSummary } from '../../../domain/course/quiz'
import type {
  QuizAttemptRecord,
  QuizAttemptRepository,
  RecentQuizAttempt,
} from '../../../domain/ports/quiz-attempt-repository.port'
import type { Database } from './db'
import { lockLearningOwner } from './learning-owner-lock'
import { readQuizSummaries, saveQuizAttempt } from './quiz-attempt-store'
import { courses, lessons, quizAttempts } from './schema'

export class DrizzleQuizAttemptRepository implements QuizAttemptRepository {
  constructor(private readonly db: Database) {}

  async save(
    attempt: QuizAttemptRecord,
    guard?: { cooldownMs: number; revision?: string },
  ): Promise<boolean> {
    // Fecha a corrida check-then-act de dois submits simultâneos: o advisory
    // xact-lock serializa por (aluno, bloco) — escopo mínimo, não trava outros
    // alunos — e o cooldown é RE-checado dentro da seção crítica. O lock solta
    // sozinho no commit/rollback.
    return this.db.transaction(async (tx) => {
      await lockLearningOwner(tx, attempt)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`${attempt.userId}:${attempt.blockId}`}, 0))`,
      )
      return saveQuizAttempt(tx, attempt, guard)
    })
  }

  async summarizeByBlockIds(
    userId: string,
    blockIds: string[],
  ): Promise<Map<string, QuizAttemptSummary>> {
    if (blockIds.length === 0) return new Map()
    return readQuizSummaries(this.db, { userId }, { kind: 'blocks', blockIds })
  }

  async listRecentByUser(userId: string, limit: number): Promise<RecentQuizAttempt[]> {
    const rows = await this.db
      .select({
        blockId: quizAttempts.blockId,
        lessonId: quizAttempts.lessonId,
        lessonTitle: lessons.title,
        courseTitle: courses.title,
        score: quizAttempts.score,
        passed: quizAttempts.passed,
        createdAt: quizAttempts.createdAt,
      })
      .from(quizAttempts)
      .leftJoin(lessons, eq(lessons.id, quizAttempts.lessonId))
      .leftJoin(courses, eq(courses.id, quizAttempts.courseId))
      .where(eq(quizAttempts.userId, userId))
      .orderBy(desc(quizAttempts.createdAt), desc(quizAttempts.id))
      .limit(limit)
    return rows.map((r) => ({
      ...r,
      lessonTitle: r.lessonTitle ?? null,
      courseTitle: r.courseTitle ?? null,
    }))
  }
}

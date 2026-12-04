import { and, desc, eq, inArray } from 'drizzle-orm'
import type { QuizAttemptSummary } from '../../../domain/course/quiz'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { QuizAttemptRecord } from '../../../domain/ports/quiz-attempt-repository.port'
import type { Database } from './db'
import type { LessonFactOwner } from './learning-subject-coordinates'
import { lessonBlocks, lessonEvidence, quizAttempts } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Caller owns subject and quiz locks; canonical callers also qualify lesson/window. */
export async function saveQuizAttempt(
  tx: Transaction,
  attempt: QuizAttemptRecord,
  guard?: { cooldownMs: number; revision?: string },
): Promise<boolean> {
  const rows = await tx
    .select({ passed: quizAttempts.passed, createdAt: quizAttempts.createdAt })
    .from(quizAttempts)
    .where(
      and(
        eq(quizAttempts.subjectKind, attempt.subjectKind),
        eq(quizAttempts.userId, attempt.userId),
        eq(quizAttempts.blockId, attempt.blockId),
      ),
    )
    // `id` como desempate determinístico: dois submits no MESMO ms (duplo-clique/
    // retry) não deixam `rows[0]` ambíguo (afeta lastScore/lastPassed/cooldown).
    .orderBy(desc(quizAttempts.createdAt), desc(quizAttempts.id))
  const last = rows[0]
  const everPassed = rows.some((r) => r.passed)
  const blocked =
    last !== undefined &&
    !everPassed &&
    !last.passed &&
    last.createdAt.getTime() + (guard?.cooldownMs ?? 0) > attempt.createdAt.getTime()
  if (blocked) return false
  const inserted = await tx
    .insert(quizAttempts)
    .values(attempt)
    .onConflictDoNothing({ target: quizAttempts.id })
    .returning({ id: quizAttempts.id })
  if (!inserted.length) throw new LearningConflictError()
  const [block] = await tx
    .select()
    .from(lessonBlocks)
    .where(eq(lessonBlocks.id, attempt.blockId))
    .for('share')
  if (guard?.revision && (!block || block.archivedAt || block.contentRevision !== guard.revision))
    throw new LearningConflictError()
  if (block) {
    const evidence = await tx
      .insert(lessonEvidence)
      .values({
        id: attempt.id,
        userId: attempt.userId,
        subjectKind: attempt.subjectKind,
        accountId: attempt.accountId,
        lessonId: attempt.lessonId,
        blockId: attempt.blockId,
        kind: 'quiz',
        revision: block.contentRevision,
        createdAt: attempt.createdAt,
        payload: { ...attempt, definition: block.content, verifiedBy: 'server' },
      })
      .onConflictDoNothing({ target: lessonEvidence.id })
      .returning({ id: lessonEvidence.id })
    if (!evidence.length) throw new LearningConflictError()
  }
  return true
}

/** Shared aggregation; lesson scope is required for native subject reads. */
export async function readQuizSummaries(
  store: Pick<Database, 'select'>,
  /** Sem `subjectKind`, lê as do UUID inteiro (caminhos antigos e leituras da equipe). */
  owner: { userId: string; subjectKind?: LessonFactOwner['subjectKind'] },
  scope: { kind: 'lesson'; lessonId: string } | { kind: 'blocks'; blockIds: string[] },
): Promise<Map<string, QuizAttemptSummary>> {
  if (scope.kind === 'blocks' && scope.blockIds.length === 0) return new Map()
  // Tentativas de um aluno por quiz são poucas; agrega em memória (a linha mais
  // recente por bloco vem primeiro graças ao ORDER BY).
  const rows = await store
    .select({
      blockId: quizAttempts.blockId,
      score: quizAttempts.score,
      passed: quizAttempts.passed,
      createdAt: quizAttempts.createdAt,
    })
    .from(quizAttempts)
    .where(
      and(
        owner.subjectKind ? eq(quizAttempts.subjectKind, owner.subjectKind) : undefined,
        eq(quizAttempts.userId, owner.userId),
        scope.kind === 'lesson'
          ? eq(quizAttempts.lessonId, scope.lessonId)
          : inArray(quizAttempts.blockId, scope.blockIds),
      ),
    )
    // Desempate determinístico no mesmo ms (ver save()): a linha mais recente por
    // bloco define lastScore/lastPassed/lastAttemptAt do resumo.
    .orderBy(desc(quizAttempts.createdAt), desc(quizAttempts.id))
  const out = new Map<string, QuizAttemptSummary>()
  for (const r of rows) {
    const existing = out.get(r.blockId)
    if (!existing) {
      out.set(r.blockId, {
        attemptsCount: 1,
        lastScore: r.score,
        lastPassed: r.passed,
        lastAttemptAt: r.createdAt,
        everPassed: r.passed,
      })
      continue
    }
    existing.attemptsCount += 1
    existing.everPassed = existing.everPassed || r.passed
  }
  return out
}

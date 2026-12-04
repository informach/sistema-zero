import { ValidationError } from '@sistemazero/core/errors'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, count, eq, isNull, sql } from 'drizzle-orm'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import {
  GALLERY_COPY_CLEANUP_DELAY_MS,
  GALLERY_COPY_COMMIT_TTL_MS,
  GALLERY_COPY_PENDING_LIMIT,
  type GalleryCopyAttempt,
} from '../../../domain/ports/gallery-copy-repository.port'
import type { Database } from './db'
import { galleryCopyAttempts, learningLessonSubjects, lessonBlocks } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Caller holds subject locks. Native quota never adopts unknown namespace facts. */
export async function reserveGalleryCopy(
  tx: Transaction,
  attempt: GalleryCopyAttempt,
  now: Date,
  subjectKind: LearningStorageIdentity['kind'] | null,
): Promise<void> {
  let pendingCount: number
  if (subjectKind === null) {
    // Caminho antigo: conta as do UUID inteiro, como antes.
    const [pending] = await tx
      .select({ total: count() })
      .from(galleryCopyAttempts)
      .where(
        and(
          eq(galleryCopyAttempts.userId, attempt.userId),
          isNull(galleryCopyAttempts.retainedAt),
          isNull(galleryCopyAttempts.completedAt),
        ),
      )
    pendingCount = pending?.total ?? 0
  } else {
    // Jornada única (0244): só as do próprio sujeito. Cópia pendente numa aula ainda sem vínculo
    // do mesmo tipo não é escondida do limite: pede classificação, como os outros fatos.
    const [counts] = await tx.execute<{ unclassified: number; total: number }>(sql`
      select count(*) filter (where ${learningLessonSubjects.subjectId} is null)::int as unclassified,
        count(*)::int as total
      from ${galleryCopyAttempts}
      left join ${lessonBlocks} on ${lessonBlocks.id}=${galleryCopyAttempts.blockId}
      left join ${learningLessonSubjects}
        on ${learningLessonSubjects.subjectKind}=${galleryCopyAttempts.subjectKind}
        and ${learningLessonSubjects.subjectId}=${galleryCopyAttempts.userId}
        and ${learningLessonSubjects.lessonId}=${lessonBlocks.lessonId}
      where ${galleryCopyAttempts.userId}=${attempt.userId}::uuid
        and ${galleryCopyAttempts.subjectKind}=${subjectKind}
        and ${galleryCopyAttempts.retainedAt} is null and ${galleryCopyAttempts.completedAt} is null`)
    if (counts?.unclassified) throw new LearningSubjectClassificationRequiredError()
    pendingCount = counts?.total ?? 0
  }
  if (pendingCount >= GALLERY_COPY_PENDING_LIMIT)
    throw new ValidationError('Há muitos envios em andamento. Aguarde antes de tentar novamente.')
  const inserted = await tx
    .insert(galleryCopyAttempts)
    .values({
      ...attempt,
      createdAt: now,
      expiresAt: new Date(now.getTime() + GALLERY_COPY_COMMIT_TTL_MS),
      notBefore: new Date(now.getTime() + GALLERY_COPY_CLEANUP_DELAY_MS),
    })
    .onConflictDoNothing({ target: galleryCopyAttempts.generation })
    .returning({ generation: galleryCopyAttempts.generation })
  if (!inserted.length) throw new LearningConflictError()
}

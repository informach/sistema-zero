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
    const [counts] = await tx.execute<{ unclassified: number; total: number }>(sql`
      select count(*) filter (where ${learningLessonSubjects.subjectKind} is null)::int as unclassified,
        count(*) filter (where ${learningLessonSubjects.subjectKind}=${subjectKind})::int as total
      from ${galleryCopyAttempts}
      left join ${lessonBlocks} on ${lessonBlocks.id}=${galleryCopyAttempts.blockId}
      left join ${learningLessonSubjects} on ${learningLessonSubjects.subjectId}=${galleryCopyAttempts.userId}
        and ${learningLessonSubjects.lessonId}=${lessonBlocks.lessonId}
      where ${galleryCopyAttempts.userId}=${attempt.userId}::uuid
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

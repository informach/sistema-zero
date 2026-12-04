import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import type { Database } from './db'
import type { LessonFactOwner } from './learning-subject-coordinates'
import { type LessonFactExecutor, upsertLessonFact } from './lesson-fact-key-transition'
import { lessonCompletions, lessonProgress } from './schema'

type Store = Pick<Database, 'select' | 'insert'>

/**
 * SQL primitives; the caller qualifies the subject, lesson and authorization window. The owner is
 * the qualified subject (Jornada única): adult and profile with the same UUID never share a row.
 */
export async function recordLessonCompletion(
  store: Store,
  owner: LessonFactOwner,
  lessonId: string,
  courseId: string,
  at: Date,
): Promise<boolean> {
  const inserted = await store
    .insert(lessonCompletions)
    .values({
      id: randomUUID(),
      userId: owner.userId,
      subjectKind: owner.subjectKind,
      lessonId,
      courseId,
      completedAt: at,
    })
    .onConflictDoNothing()
    .returning({ id: lessonCompletions.id })
  return inserted.length > 0
}

export async function readLessonCompletion(store: Store, owner: LessonFactOwner, lessonId: string) {
  const [row] = await store
    .select({ completedAt: lessonCompletions.completedAt })
    .from(lessonCompletions)
    .where(
      and(
        eq(lessonCompletions.subjectKind, owner.subjectKind),
        eq(lessonCompletions.userId, owner.userId),
        eq(lessonCompletions.lessonId, lessonId),
      ),
    )
    .limit(1)
  return row?.completedAt ?? null
}

export async function saveLessonVideoPosition(
  store: LessonFactExecutor,
  owner: LessonFactOwner,
  lessonId: string,
  courseId: string,
  positionSeconds: number,
  at: Date,
): Promise<void> {
  await upsertLessonFact(store, (fact) =>
    fact
      .insert(lessonProgress)
      .values({
        id: randomUUID(),
        userId: owner.userId,
        subjectKind: owner.subjectKind,
        lessonId,
        courseId,
        positionSeconds,
        updatedAt: at,
      })
      .onConflictDoUpdate({
        target: [lessonProgress.subjectKind, lessonProgress.userId, lessonProgress.lessonId],
        set: { positionSeconds, updatedAt: at },
      }),
  )
}

export async function readLessonVideoPosition(
  store: Store,
  owner: LessonFactOwner,
  lessonId: string,
) {
  const [row] = await store
    .select({ positionSeconds: lessonProgress.positionSeconds })
    .from(lessonProgress)
    .where(
      and(
        eq(lessonProgress.subjectKind, owner.subjectKind),
        eq(lessonProgress.userId, owner.userId),
        eq(lessonProgress.lessonId, lessonId),
      ),
    )
    .limit(1)
  return row?.positionSeconds ?? null
}

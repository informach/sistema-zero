import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import type { Database } from './db'
import { lessonCompletions, lessonProgress } from './schema'

type Store = Pick<Database, 'select' | 'insert'>

/** SQL primitives; the caller qualifies the subject, lesson and authorization window. */
export async function recordLessonCompletion(
  store: Store,
  userId: string,
  lessonId: string,
  courseId: string,
  at: Date,
): Promise<boolean> {
  const inserted = await store
    .insert(lessonCompletions)
    .values({ id: randomUUID(), userId, lessonId, courseId, completedAt: at })
    .onConflictDoNothing({ target: [lessonCompletions.userId, lessonCompletions.lessonId] })
    .returning({ id: lessonCompletions.id })
  return inserted.length > 0
}

export async function readLessonCompletion(store: Store, userId: string, lessonId: string) {
  const [row] = await store
    .select({ completedAt: lessonCompletions.completedAt })
    .from(lessonCompletions)
    .where(and(eq(lessonCompletions.userId, userId), eq(lessonCompletions.lessonId, lessonId)))
    .limit(1)
  return row?.completedAt ?? null
}

export async function saveLessonVideoPosition(
  store: Store,
  userId: string,
  lessonId: string,
  courseId: string,
  positionSeconds: number,
  at: Date,
): Promise<void> {
  await store
    .insert(lessonProgress)
    .values({ id: randomUUID(), userId, lessonId, courseId, positionSeconds, updatedAt: at })
    .onConflictDoUpdate({
      target: [lessonProgress.userId, lessonProgress.lessonId],
      set: { positionSeconds, updatedAt: at },
    })
}

export async function readLessonVideoPosition(store: Store, userId: string, lessonId: string) {
  const [row] = await store
    .select({ positionSeconds: lessonProgress.positionSeconds })
    .from(lessonProgress)
    .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, lessonId)))
    .limit(1)
  return row?.positionSeconds ?? null
}

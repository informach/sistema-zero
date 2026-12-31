import { randomUUID } from 'node:crypto'
import { lessonTools, type ToolConfig } from '@sistemazero/core/course-tools'
import { and, eq, sql } from 'drizzle-orm'
import { persistGrants } from './course-tool-grants'
import type { Database } from './db'
import type { LessonFactOwner } from './learning-subject-coordinates'
import { courses, lessonCompletions, lessonProgress } from './schema'

type Store = Pick<Database, 'select' | 'insert' | 'update'>

/**
 * SQL primitives; the caller qualifies the subject, lesson and authorization window. The owner is
 * the qualified subject (Jornada única): adult and profile with the same UUID never share a row.
 *
 * Sistema Zero Escola, revisão da E6: a conclusão continua única (`completed_at` é a primeira, e só
 * ela devolve `true`: prêmios e certificado não se repetem). Cada passada nova grava
 * `last_completed_at` (nunca para trás), a prova de que o perfil passou pela aula de novo, que o
 * "Feita antes" usa quando a família não compartilha o que veio antes.
 */
export async function recordLessonCompletion(
  store: Store,
  owner: LessonFactOwner,
  lessonId: string,
  courseId: string,
  at: Date,
  config?: ToolConfig | null,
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
      lastCompletedAt: at,
    })
    .onConflictDoNothing()
    .returning({ id: lessonCompletions.id })
  if (owner.subjectKind === 'adult_account') {
    const tools =
      config === undefined
        ? (
            await store
              .select({ config: courses.courseTools })
              .from(courses)
              .where(eq(courses.id, courseId))
          )[0]?.config
        : config
    await persistGrants(store, owner.userId, courseId, lessonTools(tools, lessonId), at)
  }
  if (inserted.length > 0) return true
  await store
    .update(lessonCompletions)
    .set({
      // SQL cru: o instante vai como texto ISO (o `Date` bindado quebra no runtime do container).
      lastCompletedAt: sql`greatest(coalesce(${lessonCompletions.lastCompletedAt}, ${lessonCompletions.completedAt}), ${at.toISOString()}::timestamptz)`,
    })
    .where(
      and(
        eq(lessonCompletions.userId, owner.userId),
        eq(lessonCompletions.subjectKind, owner.subjectKind),
        eq(lessonCompletions.lessonId, lessonId),
      ),
    )
  return false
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
  store: Store,
  owner: LessonFactOwner,
  lessonId: string,
  courseId: string,
  positionSeconds: number,
  at: Date,
): Promise<void> {
  await store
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
    })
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

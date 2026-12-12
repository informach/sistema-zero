import { randomUUID } from 'node:crypto'
import { defaultLessonSection } from '@sistemazero/core/learning'
import { asc, eq, sql } from 'drizzle-orm'
import type { Database } from './db'
import { activeLessonBlocks as lessonBlocks, lessonStructures, lessons } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export async function readLessonStructure(store: Pick<Database, 'select'>, lessonId: string) {
  const [row] = await store
    .select()
    .from(lessonStructures)
    .where(eq(lessonStructures.lessonId, lessonId))
  return row ? { revision: row.revision, sections: row.sections } : null
}
export async function lockLessonStructure(tx: Transaction, lessonId: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`lesson-block-order:${lessonId}`}, 0))`,
  )
}
/** Learners read the same structure concurrently; catalogue writers keep the exclusive lock above. */
export async function lockLessonStructureForLearning(tx: Transaction, lessonId: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock_shared(hashtextextended(${`lesson-block-order:${lessonId}`}, 0))`,
  )
}
/** Runs in the block mutation transaction, under the lesson lock. Keeps every block reachable. */
export async function syncLessonStructure(tx: Transaction, lessonId: string, reorder = false) {
  const [lesson] = await tx
    .select({ title: lessons.title })
    .from(lessons)
    .where(eq(lessons.id, lessonId))
  if (!lesson) return
  const blocks = await tx
    .select({ id: lessonBlocks.id, kind: lessonBlocks.kind })
    .from(lessonBlocks)
    .where(eq(lessonBlocks.lessonId, lessonId))
    .orderBy(asc(lessonBlocks.sortOrder))
  const [current] = await tx
    .select()
    .from(lessonStructures)
    .where(eq(lessonStructures.lessonId, lessonId))
  const ids = new Set(blocks.map((b) => b.id))
  const workspaces = new Set(
    blocks
      .filter(
        (b) =>
          b.kind === 'studio' || b.kind === 'pinta' || b.kind === 'molda' || b.kind === 'pensa',
      )
      .map((b) => b.id),
  )
  const sections = current?.sections.map((s) => ({
    ...s,
    blockIds: reorder
      ? blocks.filter((b) => s.blockIds.includes(b.id)).map((b) => b.id)
      : s.blockIds.filter((id) => ids.has(id)),
    workspaceBlockId:
      s.workspaceBlockId && workspaces.has(s.workspaceBlockId) ? s.workspaceBlockId : null,
  })) ?? [defaultLessonSection(lessonId, lesson.title, [])]
  const placed = new Set(sections.flatMap((s) => s.blockIds))
  const last = sections.at(-1)
  if (last) last.blockIds.push(...blocks.filter((b) => !placed.has(b.id)).map((b) => b.id))
  if (JSON.stringify(current?.sections) === JSON.stringify(sections)) return
  await tx
    .insert(lessonStructures)
    .values({ lessonId, sections, revision: randomUUID() })
    .onConflictDoUpdate({
      target: lessonStructures.lessonId,
      set: { sections, revision: randomUUID() },
    })
}

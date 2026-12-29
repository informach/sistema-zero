import {
  LIVE_QUALIFICATION_TOOLS,
  type LiveQualificationMatrix,
  liveQualificationMatrix,
  liveToolsOfBlocks,
} from '@sistemazero/core/live'
import { and, eq, inArray } from 'drizzle-orm'
import type { Database } from './db'
import { editorialChecks, editorialItems } from './editorial.schema'
import { activeLessonBlocks, lessons } from './schema'

/**
 * A matriz de qualificação de um curso para a oficina (Etapa 4): as ferramentas usadas pelas aulas
 * PUBLICADAS e as conferências "testado no tablet" marcadas no editorial do curso.
 */
export async function readLiveQualificationMatrix(
  db: Pick<Database, 'select' | 'selectDistinct'>,
  courseId: string,
): Promise<LiveQualificationMatrix> {
  const kinds = await db
    .selectDistinct({ kind: activeLessonBlocks.kind })
    .from(activeLessonBlocks)
    .innerJoin(lessons, eq(lessons.id, activeLessonBlocks.lessonId))
    .where(
      and(
        eq(lessons.courseId, courseId),
        eq(lessons.isPublished, true),
        inArray(activeLessonBlocks.kind, [...LIVE_QUALIFICATION_TOOLS]),
      ),
    )
  const checks = await db
    .select({ key: editorialChecks.checkKey })
    .from(editorialChecks)
    .innerJoin(editorialItems, eq(editorialItems.id, editorialChecks.itemId))
    .where(and(eq(editorialItems.targetKind, 'course'), eq(editorialItems.targetId, courseId)))
  return liveQualificationMatrix(
    liveToolsOfBlocks(kinds.map((row) => row.kind)),
    checks.map((row) => row.key),
  )
}

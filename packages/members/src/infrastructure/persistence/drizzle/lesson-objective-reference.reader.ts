import { and, eq, isNull, sql } from 'drizzle-orm'
import type { LessonObjectiveReferenceReader } from '../../../domain/ports/lesson-objective-reference-reader.port'
import type { Database } from './db'
import { lessonBlocks as blocks } from './schema'
import { studioObjectiveExamplesProjection } from './studio-objective-examples-projection'

/** One indexed block/revision lookup. Only the two referenced snapshots cross the driver. */
export class DrizzleLessonObjectiveReferenceReader implements LessonObjectiveReferenceReader {
  constructor(private readonly db: Database) {}

  async isCurrent(input: Parameters<LessonObjectiveReferenceReader['isCurrent']>[0]) {
    const [row] = await this.db
      .select({ id: blocks.id })
      .from(blocks)
      .where(
        and(
          eq(blocks.id, input.blockId),
          eq(blocks.lessonId, input.lessonId),
          eq(blocks.kind, 'studio'),
          eq(blocks.contentRevision, input.contentRevision),
          isNull(blocks.archivedAt),
          sql`${blocks}.xmin::text = ${input.referenceRevision}`,
        ),
      )
      .limit(1)
    return row !== undefined
  }

  async read(input: Parameters<LessonObjectiveReferenceReader['read']>[0]) {
    const projection = studioObjectiveExamplesProjection(blocks.content, input.sectionId)
    const [row] = await this.db
      .select({ registry: projection, referenceRevision: sql<string>`${blocks}.xmin::text` })
      .from(blocks)
      .where(
        and(
          eq(blocks.id, input.blockId),
          eq(blocks.lessonId, input.lessonId),
          eq(blocks.kind, 'studio'),
          eq(blocks.contentRevision, input.contentRevision),
          isNull(blocks.archivedAt),
        ),
      )
      .limit(1)
    return row
      ? { registry: row.registry ?? undefined, referenceRevision: row.referenceRevision }
      : null
  }
}

import { and, eq, sql } from 'drizzle-orm'
import type { LessonObjectiveReferenceReader } from '../../../domain/ports/lesson-objective-reference-reader.port'
import type { Database } from './db'
import { activeLessonBlocks as blocks } from './schema'

/** One indexed block/revision lookup. Only the two referenced snapshots cross the driver. */
export class DrizzleLessonObjectiveReferenceReader implements LessonObjectiveReferenceReader {
  constructor(private readonly db: Database) {}

  async isCurrent(input: Parameters<LessonObjectiveReferenceReader['read']>[0]) {
    const [row] = await this.db
      .select({ id: blocks.id })
      .from(blocks)
      .where(
        and(
          eq(blocks.id, input.blockId),
          eq(blocks.lessonId, input.lessonId),
          eq(blocks.kind, 'studio'),
          eq(blocks.contentRevision, input.contentRevision),
        ),
      )
      .limit(1)
    return row !== undefined
  }

  async read(input: Parameters<LessonObjectiveReferenceReader['read']>[0]) {
    const registry = sql`(${blocks.content}->'projectExamples')`
    const association = sql`(${registry}->'sections'->${input.sectionId}::text)`
    const example = (role: 'entryExampleId' | 'solutionExampleId') => sql`
      case when ${association} ? ${role}::text then jsonb_build_object(
        coalesce(${association}->>${role}::text, '__invalid_reference'),
        ${registry}->'examples'->(${association}->>${role}::text)
      ) else '{}'::jsonb end`
    const projection = sql<unknown>`case
      when not (${blocks.content} ? 'projectExamples') then null
      when jsonb_typeof(${registry}) is distinct from 'object' then '{"invalid":true}'::jsonb
      when (${registry} - array['version','examples','sections']::text[]) <> '{}'::jsonb
        or jsonb_typeof(${registry}->'sections') is distinct from 'object'
        or jsonb_typeof(${registry}->'examples') is distinct from 'object'
        then '{"invalid":true}'::jsonb
      else jsonb_build_object(
        'version', ${registry}->'version',
        'sections', case when ${registry}->'sections' ? ${input.sectionId}::text
          then jsonb_build_object(${input.sectionId}::text, ${association}) else '{}'::jsonb end,
        'examples', ${example('entryExampleId')} || ${example('solutionExampleId')}
      ) end`
    const [row] = await this.db
      .select({ registry: projection })
      .from(blocks)
      .where(
        and(
          eq(blocks.id, input.blockId),
          eq(blocks.lessonId, input.lessonId),
          eq(blocks.kind, 'studio'),
          eq(blocks.contentRevision, input.contentRevision),
        ),
      )
      .limit(1)
    return row ? { registry: row.registry ?? undefined } : null
  }
}

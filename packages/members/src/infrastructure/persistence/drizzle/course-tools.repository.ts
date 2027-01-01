import type { ToolCommand, ToolState } from '@sistemazero/core/course-tools'
import { ForbiddenError } from '@sistemazero/core/http'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { and, eq, isNull, sql } from 'drizzle-orm'
import {
  changeState,
  requireGameGrant,
  type ToolStore,
  withMap,
} from '../../../application/learning/course-tools'
import { resolveGrants } from './course-tool-grants'
import type { Database } from './db'
import { readFamilyInterests } from './learning-activity-store'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { activeLessonBlocks as blocks, lessons, adultCourseTools as tools } from './schema'
export class CourseToolsRepository implements ToolStore {
  constructor(
    private db: Database,
    private clock: () => Date,
  ) {}
  async unlocked(context: LearningStorageContext, courseId: string) {
    if (context.kind !== 'adult_account') throw new ForbiddenError('A ficha é da conta adulta.')
    return withLearningStorageWrite(this.db, context, this.clock, async (tx, _, at, budget) => {
      await budget()
      return resolveGrants(tx, context.accountId, courseId, at)
    })
  }
  async access(
    context: LearningStorageContext,
    courseId: string,
    cmd?: ToolCommand,
    staff = false,
  ) {
    if (context.kind !== 'adult_account') throw new ForbiddenError('A ficha é da conta adulta.')
    const { accountId } = context
    const read = async (tx: Pick<Database, 'select'>) => {
      const [row] = await tx
        .select({ state: tools.state })
        .from(tools)
        .where(and(eq(tools.accountId, accountId), eq(tools.courseId, courseId)))
      return row?.state ?? { children: [] }
    }
    const present = async (tx: Pick<Database, 'select'>, state: ToolState) => {
      const map = await readFamilyInterests(
        tx,
        { subjectKind: 'adult_account', accountId, userId: accountId },
        courseId,
      )
      const rows = await tx
        .select({
          id: lessons.id,
          skill: sql<boolean>`${blocks.content}->'collects' @> '["exercitar"]'::jsonb`,
          readyId: sql<
            string | null
          >`case when ${blocks.content}#>>'{activity,type}' = 'platform' then ${blocks.content}#>>'{activity,readyId}' end`,
        })
        .from(blocks)
        .innerJoin(lessons, eq(lessons.id, blocks.lessonId))
        .where(
          and(
            eq(lessons.courseId, courseId),
            eq(lessons.isPublished, true),
            isNull(lessons.archivedAt),
            eq(blocks.kind, 'interactive'),
          ),
        )
      return {
        ...withMap(state, map?.topics),
        skillLessons: rows.filter((row) => row.skill).map((row) => row.id),
        activityLessons: rows.flatMap(({ id, readyId }) => (readyId ? [{ id, readyId }] : [])),
      }
    }
    if (!cmd)
      return withLearningStorageRead(this.db, context, this.clock, async (tx, _, budget) => {
        await budget()
        return present(tx, await read(tx))
      })
    return withLearningStorageWrite(this.db, context, this.clock, async (tx, _, at, budget) => {
      await budget()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${accountId + ':' + courseId},0))`,
      )
      await budget()
      if (!staff && (cmd.action === 'save' || cmd.action === 'drop'))
        requireGameGrant(await resolveGrants(tx, accountId, courseId, at, 'jogo'))
      const state = changeState(await read(tx), cmd, at.toISOString())
      await budget()
      await tx
        .insert(tools)
        .values({ accountId, courseId, state, updatedAt: at })
        .onConflictDoUpdate({
          target: [tools.accountId, tools.courseId],
          set: { state, updatedAt: at },
        })
      return present(tx, state)
    })
  }
}

import type { ToolCommand, ToolState } from '@sistemazero/core/course-tools'
import { crisisTools } from '@sistemazero/core/course-tools'
import type { CrisisCommand } from '@sistemazero/core/course-tools/crises'
import type { PlanCommand } from '@sistemazero/core/course-tools/plan-commands'
import { ForbiddenError } from '@sistemazero/core/http'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { and, eq, isNull, sql } from 'drizzle-orm'
import {
  changeState,
  requiredTool,
  requireToolGrant,
  type ToolStore,
  withMap,
} from '../../../application/learning/course-tools'
import { resolveGrants } from './course-tool-grants'
import { executeCrisis } from './crises.repository'
import type { Database } from './db'
import { readFamilyInterests } from './learning-activity-store'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { executePlan, lockTools, planScope } from './plan.repository'
import {
  adultCoursePlans,
  activeLessonBlocks as blocks,
  adultCrisisProfiles as crises,
  lessons,
  modules,
  adultCourseTools as tools,
} from './schema'
export class CourseToolsRepository implements ToolStore {
  constructor(
    private db: Database,
    private clock: () => Date,
  ) {}
  // Um curso com blocos prontos pode usar a ficha mesmo sem bônus configurado.
  async hasPublishedActivity(courseId: string) {
    const [row] = await this.db
      .select({ id: lessons.id })
      .from(lessons)
      .innerJoin(blocks, eq(blocks.lessonId, lessons.id))
      .where(
        and(
          eq(lessons.courseId, courseId),
          eq(lessons.isPublished, true),
          isNull(lessons.archivedAt),
          eq(blocks.kind, 'interactive'),
          sql`${blocks.content}#>>'{activity,type}' = 'platform'`,
        ),
      )
      .limit(1)
    return !!row
  }
  async crisis(
    context: LearningStorageContext,
    courseId: string,
    cmd: CrisisCommand,
    staff: boolean,
  ) {
    if (context.kind !== 'adult_account') throw new ForbiddenError('A ficha é da conta adulta.')
    const { accountId } = context
    return withLearningStorageWrite(this.db, context, this.clock, async (tx, _, at, budget) => {
      await budget()
      await lockTools(tx, accountId, courseId)
      const grants = await resolveGrants(tx, accountId, courseId, at, cmd.tool)
      if (!staff) requireToolGrant(crisisTools[cmd.tool], grants)
      await budget()
      return executeCrisis(tx, accountId, courseId, cmd, at)
    })
  }
  async plan(context: LearningStorageContext, courseId: string, cmd: PlanCommand, staff: boolean) {
    if (context.kind !== 'adult_account') throw new ForbiddenError('A ficha é da conta adulta.')
    const { accountId } = context
    const tool = requiredTool(cmd)
    if (!tool) throw new ForbiddenError('Confira a ferramenta.')
    return withLearningStorageWrite(this.db, context, this.clock, async (tx, _, at, budget) => {
      await budget()
      await lockTools(tx, accountId, courseId)
      await budget()
      const grants = await resolveGrants(tx, accountId, courseId, at, tool.id)
      if (!staff) requireToolGrant(tool, grants)
      await budget()
      return executePlan(tx, accountId, courseId, cmd, at, budget)
    })
  }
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
        .innerJoin(modules, eq(modules.id, lessons.moduleId))
        .orderBy(modules.sortOrder, lessons.sortOrder, lessons.id)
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
        legacyUses: map?.uses,
        weekDue:
          !!state.reflection?.due &&
          state.reflection.due <= this.clock().toISOString() &&
          state.reflection.week === undefined,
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
      await lockTools(tx, accountId, courseId)
      await budget()
      const tool = requiredTool(cmd)
      if (tool && !staff)
        requireToolGrant(tool, await resolveGrants(tx, accountId, courseId, at, tool.id))
      if (cmd.action === 'remove') {
        await tx
          .delete(crises)
          .where(
            and(
              eq(crises.accountId, accountId),
              eq(crises.courseId, courseId),
              eq(crises.childId, cmd.child),
            ),
          )
        await tx.delete(adultCoursePlans).where(planScope(accountId, courseId, cmd.child))
      }
      const previous = await read(tx)
      const active = previous.active
      const state = changeState(previous, cmd, at.toISOString())
      // A seleção já foi validada sob a trava da conta e do curso.
      if (cmd.action === 'select' && active === cmd.child) return present(tx, state)
      await budget()
      await tx
        .insert(tools)
        .values({ accountId, courseId, state, updatedAt: at })
        .onConflictDoUpdate({
          target: [tools.accountId, tools.courseId],
          set: { state: sql`excluded.state`, updatedAt: at },
          setWhere: sql`${tools.state} is distinct from excluded.state`,
        })
      return present(tx, state)
    })
  }
}

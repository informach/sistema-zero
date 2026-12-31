import type { ToolCommand } from '@sistemazero/core/course-tools'
import { ForbiddenError } from '@sistemazero/core/http'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import {
  changeState,
  initialState,
  type ToolStore,
} from '../../../application/learning/course-tools'
import type { Database } from './db'
import { readFamilyInterests } from './learning-activity-store'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { adultCourseTools as tools } from './schema'
export class CourseToolsRepository implements ToolStore {
  constructor(
    private db: Database,
    private clock: () => Date,
  ) {}
  async access(context: LearningStorageContext, courseId: string, cmd?: ToolCommand) {
    if (context.kind !== 'adult_account') throw new ForbiddenError('A ficha é da conta adulta.')
    const { accountId } = context
    const read = async (tx: Pick<Database, 'select'>) => {
      const [row] = await tx
        .select({ state: tools.state })
        .from(tools)
        .where(and(eq(tools.accountId, accountId), eq(tools.courseId, courseId)))
      if (row) return row.state
      const map = await readFamilyInterests(
        tx,
        { subjectKind: 'adult_account', accountId, userId: accountId },
        courseId,
      )
      return initialState(map?.topics)
    }
    if (!cmd)
      return withLearningStorageRead(this.db, context, this.clock, async (tx, _, budget) => {
        await budget()
        return read(tx)
      })
    return withLearningStorageWrite(this.db, context, this.clock, async (tx, _, at, budget) => {
      await budget()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${accountId + ':' + courseId},0))`,
      )
      await budget()
      const state = changeState(await read(tx), cmd, at.toISOString())
      await budget()
      await tx
        .insert(tools)
        .values({ accountId, courseId, state, updatedAt: at })
        .onConflictDoUpdate({
          target: [tools.accountId, tools.courseId],
          set: { state, updatedAt: at },
        })
      return state
    })
  }
}

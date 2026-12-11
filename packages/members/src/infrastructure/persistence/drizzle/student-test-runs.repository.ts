import type {
  StudentTestRunInput,
  StudentTestRunView,
} from '@sistemazero/core/studio/student-test-runs'
import { and, desc, eq, gte, lt } from 'drizzle-orm'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type { StudentTestRunsRepository } from '../../../domain/ports/student-test-runs.port'
import type { Database } from './db'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import { studioStudentTestRuns } from './schema'

const view = (row: typeof studioStudentTestRuns.$inferSelect): StudentTestRunView => ({
  projectId: row.projectId,
  projectName: row.projectName,
  total: row.total,
  passed: row.passed,
  firstFailed: row.firstFailed,
  ranAt: row.ranAt.toISOString(),
})

export class DrizzleStudentTestRunsRepository implements StudentTestRunsRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  private owner(context: LearningCreationContext) {
    const subject = this.subject(context)
    return and(
      eq(studioStudentTestRuns.subjectKind, subject.kind),
      eq(studioStudentTestRuns.subjectId, subject.id),
    )
  }
  private subject(context: LearningCreationContext) {
    const identity = context.identity
    return {
      kind: identity.kind,
      id: identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    }
  }
  async save(context: LearningCreationContext, run: StudentTestRunInput) {
    return withPrivateLearningStorage(() =>
      withLearningStorageWrite(
        this.db,
        context.storage,
        this.clock,
        async (tx, _identity, at, budget) => {
          context.assertCurrent()
          const subject = this.subject(context)
          const values = {
            projectName: run.projectName,
            total: run.total,
            passed: run.passed,
            firstFailed: run.firstFailed,
            ranAt: at,
          }
          await budget()
          await tx
            .insert(studioStudentTestRuns)
            .values({
              subjectKind: subject.kind,
              subjectId: subject.id,
              projectId: run.projectId,
              ...values,
            })
            .onConflictDoUpdate({
              target: [
                studioStudentTestRuns.subjectKind,
                studioStudentTestRuns.subjectId,
                studioStudentTestRuns.projectId,
              ],
              set: values,
            })
          context.assertCurrent()
        },
      ),
    )
  }
  async failing(context: LearningCreationContext, since: Date, limit: number) {
    return withPrivateLearningStorage(() =>
      withLearningStorageRead(
        this.db,
        context.storage,
        this.clock,
        async (tx, _identity, budget) => {
          await budget()
          const rows = await tx
            .select()
            .from(studioStudentTestRuns)
            .where(
              and(
                this.owner(context),
                gte(studioStudentTestRuns.ranAt, since),
                lt(studioStudentTestRuns.passed, studioStudentTestRuns.total),
              ),
            )
            .orderBy(desc(studioStudentTestRuns.ranAt))
            .limit(limit)
          context.assertCurrent()
          return rows.map(view)
        },
      ),
    )
  }
  async latest(context: LearningCreationContext, projectId: string) {
    return withPrivateLearningStorage(() =>
      withLearningStorageRead(
        this.db,
        context.storage,
        this.clock,
        async (tx, _identity, budget) => {
          await budget()
          const [row] = await tx
            .select()
            .from(studioStudentTestRuns)
            .where(and(this.owner(context), eq(studioStudentTestRuns.projectId, projectId)))
            .limit(1)
          context.assertCurrent()
          return row ? view(row) : null
        },
      ),
    )
  }
}

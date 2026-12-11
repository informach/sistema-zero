import type {
  StudentTestRunInput,
  StudentTestRunView,
} from '@sistemazero/core/studio/student-test-runs'
import { and, desc, eq, gte, lt } from 'drizzle-orm'
import type {
  StudentTestRunSubject,
  StudentTestRunsRepository,
} from '../../../domain/ports/student-test-runs.port'
import type { Database } from './db'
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
  constructor(private readonly db: Database) {}
  private owner(subject: StudentTestRunSubject) {
    return and(
      eq(studioStudentTestRuns.subjectKind, subject.kind),
      eq(studioStudentTestRuns.subjectId, subject.id),
    )
  }
  async save(subject: StudentTestRunSubject, run: StudentTestRunInput, at: Date) {
    const values = {
      projectName: run.projectName,
      total: run.total,
      passed: run.passed,
      firstFailed: run.firstFailed,
      ranAt: at,
    }
    await this.db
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
  }
  async failing(subject: StudentTestRunSubject, since: Date, limit: number) {
    const rows = await this.db
      .select()
      .from(studioStudentTestRuns)
      .where(
        and(
          this.owner(subject),
          gte(studioStudentTestRuns.ranAt, since),
          lt(studioStudentTestRuns.passed, studioStudentTestRuns.total),
        ),
      )
      .orderBy(desc(studioStudentTestRuns.ranAt))
      .limit(limit)
    return rows.map(view)
  }
  async latest(subject: StudentTestRunSubject, projectId: string) {
    const [row] = await this.db
      .select()
      .from(studioStudentTestRuns)
      .where(and(this.owner(subject), eq(studioStudentTestRuns.projectId, projectId)))
      .limit(1)
    return row ? view(row) : null
  }
}

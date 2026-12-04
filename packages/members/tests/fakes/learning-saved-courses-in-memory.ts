import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { CourseNotFoundError } from '../../src/domain/course/course.errors'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import { isSavedCourseVisible } from '../../src/domain/learning/saved-course'
import type { CourseRepository } from '../../src/domain/ports/course-repository.port'
import type {
  LearningSavedCourse,
  LearningSavedCourseRepository,
} from '../../src/domain/ports/learning-saved-course-repository.port'

export interface InMemorySavedCourseRow {
  subjectKind: LearningStorageIdentity['kind']
  subjectId: string
  creatorAccountSnapshotId: string
  courseId: string
  savedAt: Date
}

function coordinates(context: LearningStorageContext) {
  return context.kind === 'adult_account'
    ? { kind: context.kind, userId: context.accountId, accountId: context.accountId }
    : {
        kind: context.kind,
        userId: context.scope.identity.profileId,
        accountId: context.scope.identity.creatorAccountSnapshotId,
      }
}

/** Espelho em memória do SQL: PK (kind, sujeito, curso), ordem `saved_at desc, course_id`. */
export class InMemoryLearningSavedCourseRepository implements LearningSavedCourseRepository {
  readonly rows: InMemorySavedCourseRow[] = []
  constructor(
    private readonly courses: Pick<CourseRepository, 'findCourseById'>,
    private readonly clock: () => Date,
  ) {}
  private owned(context: LearningStorageContext) {
    const owner = coordinates(context)
    return this.rows.filter(
      (row) => row.subjectKind === owner.kind && row.subjectId === owner.userId,
    )
  }
  private project(row: InMemorySavedCourseRow, context: LearningStorageContext) {
    if (row.creatorAccountSnapshotId !== coordinates(context).accountId)
      throw new LearningConflictError()
    return { courseId: row.courseId, savedAt: row.savedAt } satisfies LearningSavedCourse
  }
  async list(context: LearningStorageContext, limit: number) {
    return this.owned(context)
      .sort(
        (a, b) => b.savedAt.getTime() - a.savedAt.getTime() || a.courseId.localeCompare(b.courseId),
      )
      .slice(0, limit)
      .map((row) => this.project(row, context))
  }
  async save(context: LearningStorageContext, courseId: string) {
    const course = await this.courses.findCourseById(courseId)
    if (!course || !isSavedCourseVisible(course, { kind: context.kind, parentSession: false }))
      throw new CourseNotFoundError()
    const existing = this.owned(context).find((row) => row.courseId === courseId)
    if (existing) return this.project(existing, context)
    const owner = coordinates(context),
      row = {
        subjectKind: owner.kind,
        subjectId: owner.userId,
        creatorAccountSnapshotId: owner.accountId,
        courseId,
        savedAt: this.clock(),
      }
    this.rows.push(row)
    return this.project(row, context)
  }
  async remove(context: LearningStorageContext, courseId: string) {
    const owner = coordinates(context),
      index = this.rows.findIndex(
        (row) =>
          row.subjectKind === owner.kind &&
          row.subjectId === owner.userId &&
          row.courseId === courseId &&
          row.creatorAccountSnapshotId === owner.accountId,
      )
    if (index >= 0) this.rows.splice(index, 1)
  }
}

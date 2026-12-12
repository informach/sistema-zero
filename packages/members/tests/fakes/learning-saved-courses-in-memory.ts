import { canonicalJson } from '@sistemazero/core/creations'
import {
  type CanonicalCreationViewer,
  canonicalCreationViewerForIdentity,
} from '@sistemazero/core/creations/storage-owner'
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
  creatorAccountSnapshotId: string | null
  originalSubject?: CanonicalCreationViewer
  courseId: string
  savedAt: Date
}

function coordinates(context: LearningStorageContext) {
  return context.kind === 'adult_account'
    ? { kind: context.kind, userId: context.accountId, accountId: context.accountId }
    : {
        kind: 'learner_profile' as const,
        userId: context.scope.identity.profileId,
        accountId: context.scope.identity.creatorAccountSnapshotId,
      }
}

/**
 * A origem do sujeito institucional (perfil sem conta criadora), o único caso em que o SQL guarda a
 * origem na linha (`institutionalSubjectOriginOn`). Adulto e perfil de família conferem só a conta
 * criadora, como no SQL: não passam pelo visualizador canônico, cujo uuid RFC recusaria ids no
 * formato da identidade (`IDENTITY_UUID_PATTERN`, sem versão nem variante), aceitos pelo SQL.
 */
function institutionalOrigin(context: LearningStorageContext): CanonicalCreationViewer | null {
  if (context.kind === 'adult_account' || context.scope.identity.creatorAccountSnapshotId !== null)
    return null
  return canonicalCreationViewerForIdentity(
    context.scope.identity,
    'generationCreatedAt' in context.scope
      ? context.scope.generationCreatedAt
      : context.scope.authCreatedAtUTC6,
  )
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
    if (
      row.creatorAccountSnapshotId !== coordinates(context).accountId ||
      (row.creatorAccountSnapshotId === null &&
        (!row.originalSubject ||
          canonicalJson(row.originalSubject) !== canonicalJson(institutionalOrigin(context))))
    )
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
    if (
      !course ||
      !isSavedCourseVisible(course, {
        kind: context.kind === 'learner_profile' ? 'learner_profile' : 'adult_account',
      })
    )
      throw new CourseNotFoundError()
    const existing = this.owned(context).find((row) => row.courseId === courseId)
    if (existing) return this.project(existing, context)
    const owner = coordinates(context),
      origin = institutionalOrigin(context),
      row: InMemorySavedCourseRow = {
        subjectKind: owner.kind,
        subjectId: owner.userId,
        creatorAccountSnapshotId: owner.accountId,
        ...(origin ? { originalSubject: origin } : {}),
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
    if (index >= 0) {
      const row = this.rows[index]
      if (!row) throw new LearningConflictError()
      this.project(row, context)
      this.rows.splice(index, 1)
    }
  }
}

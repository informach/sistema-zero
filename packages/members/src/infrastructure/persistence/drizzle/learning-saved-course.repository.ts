import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { and, desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { CourseNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { isSavedCourseVisible } from '../../../domain/learning/saved-course'
import type {
  LearningSavedCourse,
  LearningSavedCourseRepository,
} from '../../../domain/ports/learning-saved-course-repository.port'
import { creatorAccountMatches } from './creator-account-matches'
import type { Database } from './db'
import { institutionalSubjectOriginOn } from './institutional-subject-origin'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { courses, learningSavedCourses as saved } from './schema'

const LimitSchema = z.number().int().min(1).max(1000)
type Row = Pick<typeof saved.$inferSelect, 'courseId' | 'creatorAccountSnapshotId' | 'savedAt'>

function owner(identity: LearningStorageIdentity) {
  const coordinates = learningSubjectCoordinates(identity)
  return and(eq(saved.subjectKind, identity.kind), eq(saved.subjectId, coordinates.userId))
}
function project(row: Row, identity: LearningStorageIdentity): LearningSavedCourse {
  if (row.creatorAccountSnapshotId !== learningSubjectCoordinates(identity).accountId)
    throw new LearningConflictError()
  return { courseId: row.courseId, savedAt: row.savedAt }
}
const columns = {
  courseId: saved.courseId,
  creatorAccountSnapshotId: saved.creatorAccountSnapshotId,
  savedAt: saved.savedAt,
}

/**
 * "Minha lista" no namespace nativo, como a classificação: sujeito + criador histórico, janela
 * Auth até o efeito, sem licença. Guardar reconfere sob `FOR SHARE` que o curso ainda existe, está
 * acessível e pertence ao espaço do sujeito; a regra completa de visibilidade é da aplicação.
 */
export class DrizzleLearningSavedCourseRepository implements LearningSavedCourseRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  list(context: LearningStorageContext, limitInput: number) {
    const limit = LimitSchema.parse(limitInput)
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity, budget) => {
      await budget()
      const rows = await tx
        .select(columns)
        .from(saved)
        .where(owner(identity))
        .orderBy(desc(saved.savedAt), saved.courseId)
        .limit(limit)
      return rows.map((row) => project(row, identity))
    })
  }
  save(context: LearningStorageContext, courseInput: string) {
    const courseId = IdentityUuidSchema.parse(courseInput)
    return withLearningStorageWrite(this.db, context, this.clock, async (tx, identity) => {
      const [course] = await tx.select().from(courses).where(eq(courses.id, courseId)).for('share')
      if (!course || !isSavedCourseVisible(course, { kind: identity.kind, parentSession: false }))
        throw new CourseNotFoundError()
      const coordinates = learningSubjectCoordinates(identity)
      await tx
        .insert(saved)
        .values({
          ...(await institutionalSubjectOriginOn(tx, identity)),
          subjectKind: identity.kind,
          subjectId: coordinates.userId,
          creatorAccountSnapshotId: coordinates.accountId,
          courseId,
          savedAt: this.clock(),
        })
        .onConflictDoNothing({ target: [saved.subjectKind, saved.subjectId, saved.courseId] })
      const [row] = await tx
        .select(columns)
        .from(saved)
        .where(and(owner(identity), eq(saved.courseId, courseId)))
        .limit(1)
      if (!row) throw new LearningConflictError()
      return project(row, identity)
    })
  }
  async remove(context: LearningStorageContext, courseInput: string) {
    const courseId = IdentityUuidSchema.parse(courseInput)
    await withLearningStorageWrite(this.db, context, this.clock, async (tx, identity) => {
      await tx
        .delete(saved)
        .where(
          and(
            owner(identity),
            eq(saved.courseId, courseId),
            creatorAccountMatches(
              saved.creatorAccountSnapshotId,
              learningSubjectCoordinates(identity).accountId,
            ),
          ),
        )
    })
  }
}

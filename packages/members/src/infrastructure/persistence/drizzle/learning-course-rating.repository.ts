import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { learningPresentationAudience } from '@sistemazero/core/learning-identity'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { isCourseAccessible } from '../../../domain/course/course'
import { CourseNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { courseInLearningSpace } from '../../../domain/learning/learning-space'
import type { CourseRatingUpsert } from '../../../domain/ports/course-rating-repository.port'
import type {
  LearningCourseRatingRepository,
  LearningCourseRatingState,
} from '../../../domain/ports/learning-course-rating-repository.port'
import type { CourseRating } from '../../../domain/rating/course-rating'
import { creatorAccountMatches } from './creator-account-matches'
import type { Database } from './db'
import { institutionalSubjectOriginOn } from './institutional-subject-origin'
import { awardLearningEvents } from './learning-award'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { courseRatings, courses, learningCourseRatings as ratings } from './schema'

const feedbackAnswer = z.enum(['yes', 'no', 'unsure'])
const Fields = z.strictObject({
  ratingHalf: z.number().int().min(2).max(10),
  comment: z.string().max(5000).nullable(),
  feedbackAnswers: z
    .strictObject({
      importantInfo: feedbackAnswer.optional(),
      clearExplanations: feedbackAnswer.optional(),
      engagingInstructor: feedbackAnswer.optional(),
      enoughPractice: feedbackAnswer.optional(),
      meetsExpectations: feedbackAnswer.optional(),
      knowledgeable: feedbackAnswer.optional(),
    })
    .nullable(),
})
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Row = typeof ratings.$inferSelect

function owned(identity: LearningStorageIdentity, courseId: string) {
  const owner = learningSubjectCoordinates(identity)
  return and(
    eq(ratings.subjectKind, identity.kind),
    eq(ratings.subjectId, owner.userId),
    eq(ratings.courseId, courseId),
  )
}
function project(row: Row, identity: LearningStorageIdentity): CourseRating {
  const owner = learningSubjectCoordinates(identity)
  if (
    row.subjectKind !== identity.kind ||
    row.subjectId !== owner.userId ||
    row.creatorAccountSnapshotId !== owner.accountId
  )
    throw new LearningConflictError()
  return {
    id: row.id,
    userId: row.subjectId,
    courseId: row.courseId,
    ratingHalf: row.ratingHalf,
    comment: row.comment,
    feedbackAnswers: row.feedbackAnswers,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

/** Não atribui a candidata V1 por igualdade de UUID; o texto privado dela nunca sai nesta leitura. */
export async function readQualifiedLearningCourseRating(
  tx: Transaction,
  identity: LearningStorageIdentity,
  courseId: string,
): Promise<LearningCourseRatingState> {
  const owner = learningSubjectCoordinates(identity),
    [native] = await tx.select().from(ratings).where(owned(identity, courseId)).limit(1),
    [legacy] = await tx
      .select({ id: courseRatings.id })
      .from(courseRatings)
      .where(and(eq(courseRatings.userId, owner.userId), eq(courseRatings.courseId, courseId)))
      .limit(1)
  const classificationReasons: LearningCourseRatingState['classificationReasons'] = []
  if (legacy) classificationReasons.push('legacy_rating_unclassified')
  // Jornada única (J2b-2b): o XP do outro público, no mesmo UUID, é de outro sujeito (a chave do
  // XP tem o público). Não pede classificação.
  return {
    rating: native ? project(native, identity) : null,
    legacy: legacy ? 'requires_classification' : 'absent',
    classificationReasons,
  }
}

/** A aplicação fornece autoridade comercial; a persistência mantém namespace, publicação e janela até o efeito. */
export class DrizzleLearningCourseRatingRepository implements LearningCourseRatingRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  find(context: LearningStorageContext, courseInput: string) {
    const courseId = IdentityUuidSchema.parse(courseInput)
    return withLearningStorageRead(this.db, context, this.clock, (tx, identity) =>
      readQualifiedLearningCourseRating(tx, identity, courseId),
    )
  }
  async upsert(context: LearningStorageContext, courseInput: string, input: CourseRatingUpsert) {
    const courseId = IdentityUuidSchema.parse(courseInput),
      fields = Fields.parse(input)
    return withLearningStorageWrite(this.db, context, this.clock, async (tx, identity) => {
      const [course] = await tx.select().from(courses).where(eq(courses.id, courseId)).for('share')
      if (!course || !isCourseAccessible(course.status)) throw new CourseNotFoundError()
      if (!courseInLearningSpace(course, identity.kind, learningPresentationAudience(context)))
        throw new ForbiddenError('Este curso não pertence a este espaço de aprendizagem.')
      const [previous] = await tx.select().from(ratings).where(owned(identity, courseId)).limit(1)
      if (previous) project(previous, identity)
      const owner = learningSubjectCoordinates(identity),
        at = this.clock()
      const [row] = await tx
        .insert(ratings)
        .values({
          ...(await institutionalSubjectOriginOn(tx, identity)),
          id: randomUUID(),
          subjectKind: identity.kind,
          subjectId: owner.userId,
          creatorAccountSnapshotId: owner.accountId,
          courseId,
          ...fields,
          createdAt: at,
          updatedAt: at,
        })
        .onConflictDoUpdate({
          target: [ratings.subjectKind, ratings.subjectId, ratings.courseId],
          set: { ...fields, updatedAt: at },
          where: creatorAccountMatches(ratings.creatorAccountSnapshotId, owner.accountId),
        })
        .returning()
      if (!row) throw new LearningConflictError()
      if (course.learner !== 'parents')
        await awardLearningEvents(
          tx,
          identity,
          [{ sourceType: 'course_rated', sourceId: courseId, amount: 0 }],
          at,
        )
      return project(row, identity)
    })
  }
}

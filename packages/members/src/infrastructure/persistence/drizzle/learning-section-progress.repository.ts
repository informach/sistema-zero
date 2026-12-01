import { ForbiddenError } from '@sistemazero/core/http'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { and, eq } from 'drizzle-orm'
import { LessonNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type {
  LearningSectionProgressRepository,
  SaveLearningSectionProgress,
} from '../../../domain/ports/learning-section-progress-repository.port'
import type { Database } from './db'
import { bindLearningLessonSubject, readLearningLessonSubject } from './learning-lesson-subject'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { lockLessonStructure } from './lesson-structure'
import { courses, lessonSectionProgress, lessons } from './schema'
import { readSectionProgress, writeSectionProgress } from './section-progress-store'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Qualifies the physical lesson namespace, not a commercial permission to open that lesson. */
async function readLessonCourse(tx: Transaction, lessonId: string) {
  const [course] = await tx
    .select({ id: courses.id, audience: courses.audience, learner: courses.learner })
    .from(lessons)
    .innerJoin(courses, eq(courses.id, lessons.courseId))
    .where(eq(lessons.id, lessonId))
    .limit(1)
  if (!course) throw new LessonNotFoundError()
  return course
}

async function lockLessonCourse(tx: Transaction, lessonId: string) {
  const reference = await readLessonCourse(tx, lessonId)
  const [course] = await tx
    .select({ id: courses.id, audience: courses.audience, learner: courses.learner })
    .from(courses)
    .where(eq(courses.id, reference.id))
    .for('share')
  if (!course) throw new LessonNotFoundError()
  // Match catalogue publication: course row -> structure advisory -> lesson row.
  await lockLessonStructure(tx, lessonId)
  const [lesson] = await tx
    .select({ courseId: lessons.courseId })
    .from(lessons)
    .where(eq(lessons.id, lessonId))
    .for('share')
  if (!lesson) throw new LessonNotFoundError()
  if (lesson.courseId !== course.id) throw new LearningConflictError()
  return course
}

function assertLessonSubject(
  identity: LearningStorageIdentity,
  course: Awaited<ReturnType<typeof readLessonCourse>>,
) {
  const childLesson = course.audience === 'kids' && course.learner === 'child'
  if ((identity.kind === 'learner_profile') !== childLesson)
    throw new ForbiddenError('Esta aula não pertence a este espaço de aprendizagem.')
}

async function assertProvenance(
  tx: Transaction,
  identity: LearningStorageIdentity,
  lessonId: string,
) {
  const coordinates = learningSubjectCoordinates(identity)
  const rows = await tx
    .select({ accountId: lessonSectionProgress.accountId })
    .from(lessonSectionProgress)
    .where(
      and(
        eq(lessonSectionProgress.userId, coordinates.userId),
        eq(lessonSectionProgress.lessonId, lessonId),
      ),
    )
  if (rows.some((row) => row.accountId !== coordinates.accountId)) throw new LearningConflictError()
}

/** No fallback to legacy owner or login fence for children. All SQL shares one subject transaction. */
export class DrizzleLearningSectionProgressRepository implements LearningSectionProgressRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(context: LearningStorageContext, lessonId: string) {
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
      await readLearningLessonSubject(tx, identity, lessonId)
      assertLessonSubject(identity, await readLessonCourse(tx, lessonId))
      await assertProvenance(tx, identity, lessonId)
      return readSectionProgress(tx, learningSubjectCoordinates(identity), lessonId)
    })
  }
  async save(context: LearningStorageContext, input: SaveLearningSectionProgress) {
    const command = structuredClone(input)
    await withLearningStorageWrite(this.db, context, this.clock, async (tx, identity, at) => {
      await readLearningLessonSubject(tx, identity, command.lessonId)
      assertLessonSubject(identity, await lockLessonCourse(tx, command.lessonId))
      await assertProvenance(tx, identity, command.lessonId)
      if (!command.records.length) return
      await bindLearningLessonSubject(tx, identity, command.lessonId, at)
      await writeSectionProgress(tx, learningSubjectCoordinates(identity), command)
    })
  }
}

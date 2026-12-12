import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { learningPresentationAudience } from '@sistemazero/core/learning-identity'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { isCourseAccessible } from '../../../domain/course/course'
import { CourseNotFoundError } from '../../../domain/course/course.errors'
import { courseInLearningSpace } from '../../../domain/learning/learning-space'
import type {
  LearningCourseProgress,
  LearningCourseProgressReader,
} from '../../../domain/ports/learning-course-progress-reader.port'
import { DrizzleCourseRepository } from './course.repository'
import type { Database } from './db'
import { assertLearningFactProvenance } from './learning-fact-provenance'
import { readLearningLessonSubjects } from './learning-lesson-subject'
import { withLearningStorageRead } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { lessonBlockProgress, lessonCompletions, lessonNavigation, lessonProgress } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** O chamador mantém a identidade real e a RR. Nenhuma licença ou binding é inventado na leitura. */
export async function readQualifiedLearningCourseProgressCollection(
  tx: Transaction,
  identity: LearningStorageIdentity,
  courseInputs: readonly string[],
  beforeSql: () => Promise<void> = async () => {},
  presentationAudience?: 'kids' | 'adult',
): Promise<Map<string, LearningCourseProgress>> {
  const courseIds = [...new Set(courseInputs.map((id) => IdentityUuidSchema.parse(id)))],
    catalogue = new DrizzleCourseRepository(tx, beforeSql),
    courses = courseIds.length ? await catalogue.findCoursesByIds(courseIds) : [],
    byCourse = new Map(courses.map((course) => [course.id, course]))
  if (
    courses.length !== courseIds.length ||
    courses.some((course) => !isCourseAccessible(course.status))
  )
    throw new CourseNotFoundError()
  for (const course of courses) {
    if (!courseInLearningSpace(course, identity.kind, presentationAudience))
      throw new ForbiddenError('Este curso não pertence a este espaço de aprendizagem.')
  }
  const outlines = await catalogue.findOutlinesByCourseIds(courseIds, { publishedOnly: true }),
    lessonIds = courseIds.flatMap((id) =>
      (outlines.get(id) ?? []).flatMap((module) => module.lessons.map((lesson) => lesson.id)),
    ),
    lessonCourse = new Map<string, string>(),
    owner = learningSubjectCoordinates(identity),
    result = new Map<string, LearningCourseProgress>()
  for (const id of courseIds) {
    const course = byCourse.get(id)
    if (!course) throw new CourseNotFoundError()
    const modules = outlines.get(id) ?? []
    for (const module of modules)
      for (const lesson of module.lessons) lessonCourse.set(lesson.id, id)
    result.set(id, {
      course,
      modules,
      completedLessonIds: [],
      totalLessons: modules.reduce((sum, module) => sum + module.lessons.length, 0),
      completedLessons: 0,
      lastCompletedAt: null,
      lastAccess: null,
    })
  }
  await readLearningLessonSubjects(tx, identity, lessonIds, beforeSql)
  await assertLearningFactProvenance(tx, identity, lessonIds, beforeSql)
  if (!lessonIds.length) return result
  await beforeSql()
  const completions = await tx
    .select({ lessonId: lessonCompletions.lessonId, at: lessonCompletions.completedAt })
    .from(lessonCompletions)
    .where(
      and(
        eq(lessonCompletions.subjectKind, owner.subjectKind),
        eq(lessonCompletions.userId, owner.userId),
        inArray(lessonCompletions.lessonId, lessonIds),
      ),
    )
  await beforeSql()
  const positions = await tx
    .select({ lessonId: lessonProgress.lessonId, at: lessonProgress.updatedAt })
    .from(lessonProgress)
    .where(
      and(
        eq(lessonProgress.subjectKind, owner.subjectKind),
        eq(lessonProgress.userId, owner.userId),
        inArray(lessonProgress.lessonId, lessonIds),
      ),
    )
  await beforeSql()
  const blocks = await tx
    .select({ lessonId: lessonBlockProgress.lessonId, at: lessonBlockProgress.updatedAt })
    .from(lessonBlockProgress)
    .where(
      and(
        eq(lessonBlockProgress.subjectKind, owner.subjectKind),
        eq(lessonBlockProgress.userId, owner.userId),
        sql`${lessonBlockProgress.accountId} is not distinct from ${owner.accountId}::uuid`,
        inArray(lessonBlockProgress.lessonId, lessonIds),
      ),
    )
  await beforeSql()
  const navigation = await tx
    .select({ lessonId: lessonNavigation.lessonId, at: lessonNavigation.updatedAt })
    .from(lessonNavigation)
    .where(
      and(
        eq(lessonNavigation.subjectKind, owner.subjectKind),
        eq(lessonNavigation.userId, owner.userId),
        sql`${lessonNavigation.accountId} is not distinct from ${owner.accountId}::uuid`,
        inArray(lessonNavigation.lessonId, lessonIds),
      ),
    )
  const completed = new Set(completions.map((item) => item.lessonId))
  for (const state of result.values()) {
    state.completedLessonIds = state.modules
      .flatMap((module) => module.lessons.map((lesson) => lesson.id))
      .filter((id) => completed.has(id))
    state.completedLessons = state.completedLessonIds.length
  }
  for (const completion of completions) {
    const id = lessonCourse.get(completion.lessonId),
      state = id ? result.get(id) : null
    if (state && (!state.lastCompletedAt || completion.at > state.lastCompletedAt))
      state.lastCompletedAt = completion.at
  }
  for (const activity of [...positions, ...blocks, ...navigation]) {
    const id = lessonCourse.get(activity.lessonId),
      state = id ? result.get(id) : null
    if (
      state &&
      (!state.lastAccess ||
        activity.at > state.lastAccess.at ||
        (activity.at.getTime() === state.lastAccess.at.getTime() &&
          activity.lessonId > state.lastAccess.lessonId))
    )
      state.lastAccess = activity
  }
  return result
}

/** O leitor de detalhe reutiliza exatamente a mesma qualificação da coleção. */
export async function readQualifiedLearningCourseProgress(
  tx: Transaction,
  identity: LearningStorageIdentity,
  courseId: string,
  beforeSql: () => Promise<void> = async () => {},
  presentationAudience?: 'kids' | 'adult',
): Promise<LearningCourseProgress> {
  const id = IdentityUuidSchema.parse(courseId),
    result = (
      await readQualifiedLearningCourseProgressCollection(
        tx,
        identity,
        [id],
        beforeSql,
        presentationAudience,
      )
    ).get(id)
  if (!result) throw new CourseNotFoundError()
  return result
}

/** Um snapshot somente de leitura para catálogo, conclusões qualificadas e última atividade. */
export class DrizzleLearningCourseProgressReader implements LearningCourseProgressReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(
    context: LearningStorageContext,
    courseInput: string,
  ): Promise<LearningCourseProgress> {
    const courseId = IdentityUuidSchema.parse(courseInput)
    return withLearningStorageRead(this.db, context, this.clock, (tx, identity) =>
      readQualifiedLearningCourseProgress(
        tx,
        identity,
        courseId,
        undefined,
        learningPresentationAudience(context),
      ),
    )
  }
}

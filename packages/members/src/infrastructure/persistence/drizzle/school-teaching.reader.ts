import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm'
import type {
  SchoolCourseMarks,
  SchoolTeachingLibraryRow,
  SchoolTeachingReader,
} from '../../../domain/ports/school-teaching-reader.port'
import { publishableLibrary } from './activity-library.repository'
import type { Database } from './db'
import {
  activities,
  activityLibraries,
  activityRevisions,
  activityRevisionWithdrawals,
  courseCurriculumRefs,
  courseSocioSkills,
  lessonCompletions,
  lessons,
} from './schema'

/** O teto das atividades do catálogo (o mesmo da leitura da criança). */
const LIBRARY_LIMIT = 200

/**
 * Sistema Zero Escola, lote A3: as leituras do Members para quem dá aula no app Escola. Só leitura.
 * Quem pode perguntar é a régua da rota (a sessão do app Escola com vínculo de equipe).
 */
export class DrizzleSchoolTeachingReader implements SchoolTeachingReader {
  constructor(private readonly db: Database) {}

  async adultCompletions(
    accountId: string,
    lessonIds: readonly string[],
  ): Promise<Map<string, Date>> {
    if (!lessonIds.length) return new Map()
    const rows = await this.db
      .select({ lessonId: lessonCompletions.lessonId, completedAt: lessonCompletions.completedAt })
      .from(lessonCompletions)
      .where(
        and(
          eq(lessonCompletions.userId, accountId),
          eq(lessonCompletions.subjectKind, 'adult_account'),
          inArray(lessonCompletions.lessonId, [...lessonIds]),
        ),
      )
    return new Map(rows.map((row) => [row.lessonId, row.completedAt]))
  }

  async libraryActivities(slug: string): Promise<SchoolTeachingLibraryRow> {
    const [library] = await this.db
      .select({
        id: activityLibraries.id,
        title: activityLibraries.title,
        description: activityLibraries.description,
      })
      .from(activityLibraries)
      .where(and(eq(activityLibraries.slug, slug), publishableLibrary))
      .limit(1)
    if (!library) return { library: null, activities: [] }
    const rows = await this.db
      .select({
        activityId: activities.id,
        revisionId: activityRevisions.id,
        title: activityRevisions.title,
        content: activityRevisions.content,
      })
      .from(activities)
      .innerJoin(activityRevisions, eq(activityRevisions.id, activities.currentRevisionId))
      .leftJoin(
        activityRevisionWithdrawals,
        eq(activityRevisionWithdrawals.revisionId, activityRevisions.id),
      )
      .where(
        and(
          eq(activities.libraryId, library.id),
          // Só a retirada que bloqueia a execução tira do ar (a régua da atividade da escola, E4).
          or(
            isNull(activityRevisionWithdrawals.revisionId),
            eq(activityRevisionWithdrawals.blocksExecution, false),
          ),
        ),
      )
      .orderBy(asc(activityRevisions.title), asc(activities.id))
      .limit(LIBRARY_LIMIT)
    return {
      library: { id: library.id, title: library.title, description: library.description || null },
      activities: rows,
    }
  }

  async courseMarks(courseIds: readonly string[]): Promise<Map<string, SchoolCourseMarks>> {
    const marks = new Map<string, SchoolCourseMarks>()
    if (!courseIds.length) return marks
    const ids = [...courseIds]
    const [refs, skills] = await Promise.all([
      this.db
        .select({ courseId: courseCurriculumRefs.courseId, code: courseCurriculumRefs.code })
        .from(courseCurriculumRefs)
        .where(inArray(courseCurriculumRefs.courseId, ids))
        .orderBy(asc(courseCurriculumRefs.courseId), asc(courseCurriculumRefs.position)),
      this.db
        .select({ courseId: courseSocioSkills.courseId, skill: courseSocioSkills.skill })
        .from(courseSocioSkills)
        .where(inArray(courseSocioSkills.courseId, ids))
        .orderBy(asc(courseSocioSkills.courseId), asc(courseSocioSkills.skill)),
    ])
    const of = (courseId: string) => {
      let found = marks.get(courseId)
      if (!found) {
        found = { bnccCodes: [], socioSkills: [] }
        marks.set(courseId, found)
      }
      return found
    }
    for (const row of refs) of(row.courseId).bnccCodes.push(row.code)
    for (const row of skills) of(row.courseId).socioSkills.push(row.skill)
    return marks
  }

  async lessonCourses(lessonIds: readonly string[]): Promise<Map<string, string>> {
    if (!lessonIds.length) return new Map()
    const rows = await this.db
      .select({ lessonId: lessons.id, courseId: lessons.courseId })
      .from(lessons)
      .where(inArray(lessons.id, [...lessonIds]))
    return new Map(rows.map((row) => [row.lessonId, row.courseId]))
  }
}

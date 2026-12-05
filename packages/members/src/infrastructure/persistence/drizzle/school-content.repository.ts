import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm'
import type { SchoolContentReader } from '../../../domain/ports/school-content-reader.port'
import type {
  SchoolAttemptRow,
  SchoolLessonRow,
  SchoolLibraryActivityRow,
} from '../../../domain/school-content/school-content'
import type { Database } from './db'
import {
  activities,
  activityAttempts,
  activityLibraries,
  activityRevisions,
  activityRevisionWithdrawals,
  courses,
  lessonStructures,
  lessons,
  modules,
} from './schema'

/**
 * Sistema Zero Escola, lote E4 (04/12/2026): as leituras do Members para a atividade da escola. Só
 * leitura. A régua de quem pode perguntar é a da rota (o consumidor `institutions`); a de quais
 * perfis, a do `institutions` (as matrículas da turma).
 */
export class DrizzleSchoolContentRepository implements SchoolContentReader {
  constructor(private readonly db: Database) {}

  async lesson(lessonId: string): Promise<SchoolLessonRow | null> {
    const [row] = await this.db
      .select({
        id: lessons.id,
        title: lessons.title,
        isPublished: lessons.isPublished,
        archivedAt: lessons.archivedAt,
        moduleArchivedAt: modules.archivedAt,
        courseId: courses.id,
        courseTitle: courses.title,
        courseStatus: courses.status,
        courseOrigin: courses.origin,
        courseAudience: courses.audience,
        courseLearner: courses.learner,
        courseModality: courses.modality,
      })
      .from(lessons)
      .innerJoin(courses, eq(courses.id, lessons.courseId))
      .leftJoin(modules, eq(modules.id, lessons.moduleId))
      .where(eq(lessons.id, lessonId))
      .limit(1)
    if (!row) return null
    return {
      id: row.id,
      title: row.title,
      courseId: row.courseId,
      courseTitle: row.courseTitle,
      courseStatus: row.courseStatus,
      courseOrigin: row.courseOrigin,
      courseAudience: row.courseAudience,
      courseLearner: row.courseLearner,
      courseModality: row.courseModality,
      lessonOnAir: row.isPublished && row.archivedAt === null && row.moduleArchivedAt === null,
    }
  }

  async structureRevisions(lessonIds: readonly string[]): Promise<Map<string, string>> {
    if (!lessonIds.length) return new Map()
    // Uma leitura para o curso inteiro (até 500 aulas), no lugar de um `getStructure` por aula.
    const rows = await this.db
      .select({ lessonId: lessonStructures.lessonId, revision: lessonStructures.revision })
      .from(lessonStructures)
      .where(inArray(lessonStructures.lessonId, [...lessonIds]))
    return new Map(rows.map((row) => [row.lessonId, row.revision]))
  }

  async libraryActivity(activityId: string): Promise<SchoolLibraryActivityRow | null> {
    const [row] = await this.db
      .select({
        activityId: activities.id,
        libraryId: activityLibraries.id,
        librarySlug: activityLibraries.slug,
        libraryTitle: activityLibraries.title,
        libraryState: activityLibraries.state,
        revisionId: activityRevisions.id,
        revisionTitle: activityRevisions.title,
        blocksExecution: activityRevisionWithdrawals.blocksExecution,
      })
      .from(activities)
      .innerJoin(activityLibraries, eq(activityLibraries.id, activities.libraryId))
      // Sem revisão publicada (`current_revision_id` nulo), a atividade não é atribuível.
      .innerJoin(activityRevisions, eq(activityRevisions.id, activities.currentRevisionId))
      .leftJoin(
        activityRevisionWithdrawals,
        eq(activityRevisionWithdrawals.revisionId, activityRevisions.id),
      )
      .where(eq(activities.id, activityId))
      .limit(1)
    if (!row) return null
    return {
      activityId: row.activityId,
      libraryId: row.libraryId,
      librarySlug: row.librarySlug,
      libraryTitle: row.libraryTitle,
      libraryState: row.libraryState,
      revisionId: row.revisionId,
      revisionTitle: row.revisionTitle,
      // Só a retirada que bloqueia a execução tira do ar (o contrato `SchoolContentResolution`);
      // sem retirada, a junção à esquerda dá nulo.
      revisionBlocked: row.blocksExecution === true,
    }
  }

  async assignmentAttempts(input: {
    institutionId: string
    assignmentId: string
    profileIds: readonly string[]
  }): Promise<SchoolAttemptRow[]> {
    if (!input.profileIds.length) return []
    // A mais nova de cada perfil, só da origem da atividade DAQUELA escola (o índice do perfil
    // estreita; a origem filtra no jsonb).
    return this.db
      .selectDistinctOn([activityAttempts.profileId], {
        profileId: activityAttempts.profileId,
        attemptId: activityAttempts.id,
        revisionId: activityAttempts.revisionId,
        state: activityAttempts.state,
        completionMode: activityAttempts.completionMode,
        startedAt: activityAttempts.startedAt,
        updatedAt: activityAttempts.updatedAt,
        completedAt: activityAttempts.completedAt,
      })
      .from(activityAttempts)
      .where(
        and(
          inArray(activityAttempts.profileId, [...input.profileIds]),
          eq(activityAttempts.originKind, 'institution_assignment'),
          sql`${activityAttempts.origin} ->> 'institutionId' = ${input.institutionId}`,
          sql`${activityAttempts.origin} ->> 'assignmentId' = ${input.assignmentId}`,
        ),
      )
      .orderBy(
        asc(activityAttempts.profileId),
        desc(activityAttempts.startedAt),
        desc(activityAttempts.id),
      )
  }
}

import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm'
import type {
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
  lessonCompletions,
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
}

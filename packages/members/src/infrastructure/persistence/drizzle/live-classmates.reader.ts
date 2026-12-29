import { and, desc, eq, inArray, isNotNull, ne, sql } from 'drizzle-orm'
import type {
  LiveClassmatesReader,
  LiveClassroom,
} from '../../../domain/ports/live-classmates.port'
import type { Database } from './db'
import { liveCohorts, liveEnrollments } from './schema'

/** As turmas ativas do perfil e os colegas com matrícula ativa na mesma turma. */
export class DrizzleLiveClassmatesReader implements LiveClassmatesReader {
  constructor(private readonly db: Database) {}
  async classroomsOf(profileId: string): Promise<LiveClassroom[]> {
    const mine = await this.db
      .select({
        cohortId: liveEnrollments.cohortId,
        title: sql<string>`${liveCohorts.document}->>'title'`,
      })
      .from(liveEnrollments)
      .innerJoin(liveCohorts, eq(liveCohorts.id, liveEnrollments.cohortId))
      .where(
        and(
          eq(liveEnrollments.learnerId, profileId),
          eq(liveEnrollments.status, 'active'),
          // Só turma de curso ao vivo (as do roteiro antigo foram arquivadas pela 0114) e que não
          // está em rascunho nem arquivada: a mesma régua do catálogo.
          isNotNull(liveCohorts.courseId),
          sql`${liveCohorts.document}->>'status' not in ('draft', 'archived')`,
        ),
      )
      // A turma mais nova primeiro, sempre a mesma entre visitas.
      .orderBy(desc(sql`${liveCohorts.document}->>'createdAt'`), desc(liveCohorts.id))
      .limit(3)
    if (!mine.length) return []
    const mates = await this.db
      .select({ cohortId: liveEnrollments.cohortId, learnerId: liveEnrollments.learnerId })
      .from(liveEnrollments)
      .where(
        and(
          inArray(
            liveEnrollments.cohortId,
            mine.map((row) => row.cohortId),
          ),
          eq(liveEnrollments.status, 'active'),
          ne(liveEnrollments.learnerId, profileId),
        ),
      )
    return mine.map((row) => ({
      cohortId: row.cohortId,
      title: row.title ?? 'Turma',
      classmateIds: [
        ...new Set(
          mates.flatMap((mate) =>
            mate.cohortId === row.cohortId && mate.learnerId ? [mate.learnerId] : [],
          ),
        ),
      ],
    }))
  }
}

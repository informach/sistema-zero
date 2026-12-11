import { and, eq, inArray, sql } from 'drizzle-orm'
import type { RankingSelfOnlyReader } from '../../../domain/ports/ranking-self-only.port'
import type { Database } from './db'
import { learningPreferences } from './schema'

/** Lê `platform.leagueSelfOnly` dos perfis pedidos (só os perfis Kids). Best-effort de quem chama. */
export class DrizzleRankingSelfOnlyReader implements RankingSelfOnlyReader {
  constructor(private readonly db: Database) {}
  async selfOnly(profileIds: readonly string[]): Promise<ReadonlySet<string>> {
    if (!profileIds.length) return new Set()
    const rows = await this.db
      .select({ id: learningPreferences.subjectId })
      .from(learningPreferences)
      .where(
        and(
          eq(learningPreferences.subjectKind, 'learner_profile'),
          inArray(learningPreferences.subjectId, [...profileIds]),
          sql`(${learningPreferences.creatorToolPreferences}->'platform'->>'leagueSelfOnly') = 'true'`,
        ),
      )
    return new Set(rows.map((row) => row.id))
  }
}

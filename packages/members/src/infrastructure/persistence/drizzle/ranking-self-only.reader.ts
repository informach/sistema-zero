import { and, eq, inArray, sql } from 'drizzle-orm'
import type { RankingSelfOnlyReader } from '../../../domain/ports/ranking-self-only.port'
import type { Database } from './db'
import { learningPreferences } from './schema'

/**
 * Lê `platform.leagueSelfOnly` dos sujeitos pedidos: os perfis Kids ("Só para mim") ou, no
 * Família, as contas adultas que saíram do ranking (redesenho do Realizador, 12/12/2026).
 * Best-effort de quem chama.
 */
export class DrizzleRankingSelfOnlyReader implements RankingSelfOnlyReader {
  constructor(private readonly db: Database) {}
  async selfOnly(
    profileIds: readonly string[],
    subjectKind: 'learner_profile' | 'adult_account' = 'learner_profile',
  ): Promise<ReadonlySet<string>> {
    if (!profileIds.length) return new Set()
    const rows = await this.db
      .select({ id: learningPreferences.subjectId })
      .from(learningPreferences)
      .where(
        and(
          eq(learningPreferences.subjectKind, subjectKind),
          inArray(learningPreferences.subjectId, [...profileIds]),
          sql`(${learningPreferences.creatorToolPreferences}->'platform'->>'leagueSelfOnly') = 'true'`,
        ),
      )
    return new Set(rows.map((row) => row.id))
  }
}

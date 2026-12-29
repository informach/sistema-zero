import { and, eq, inArray, sql } from 'drizzle-orm'
import {
  effectiveSelfOnly,
  type RankingSelfOnlyReader,
  type RankingSelfOnlySubject,
} from '../../../domain/ports/ranking-self-only.port'
import type { Database } from './db'
import { learningPreferences } from './schema'

/**
 * Lê `platform.leagueSelfOnly` dos sujeitos pedidos: os perfis Kids ("Só para mim") ou, no
 * Família, as contas adultas (redesenho do Realizador, 12/12/2026). Traz só quem tem um booleano
 * guardado; o padrão de cada público (o adulto sem escolha não aparece, 16/12/2026) sai de
 * `effectiveSelfOnly`. Best-effort de quem chama.
 */
export class DrizzleRankingSelfOnlyReader implements RankingSelfOnlyReader {
  constructor(private readonly db: Database) {}
  async selfOnly(
    profileIds: readonly string[],
    subjectKind: RankingSelfOnlySubject = 'learner_profile',
  ): Promise<ReadonlySet<string>> {
    if (!profileIds.length) return new Set()
    const choice = sql<boolean>`(${learningPreferences.creatorToolPreferences}->'platform'->'leagueSelfOnly')::boolean`
    const rows = await this.db
      .select({ id: learningPreferences.subjectId, selfOnly: choice })
      .from(learningPreferences)
      .where(
        and(
          eq(learningPreferences.subjectKind, subjectKind),
          inArray(learningPreferences.subjectId, [...profileIds]),
          sql`jsonb_typeof(${learningPreferences.creatorToolPreferences}->'platform'->'leagueSelfOnly') = 'boolean'`,
        ),
      )
    return effectiveSelfOnly(
      profileIds,
      new Map(rows.map((row) => [row.id, row.selfOnly === true])),
      subjectKind,
    )
  }
}

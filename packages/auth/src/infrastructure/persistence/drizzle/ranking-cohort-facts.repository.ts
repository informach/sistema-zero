import {
  canonicalRankingCohortFacts,
  type RankingCohortFacts,
  type RankingCohortFactsRequest,
  RankingCohortFactsRequestSchema,
  RankingCohortFactsSchema,
} from '@sistemazero/core/ranking-cohort-facts'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import type { RankingCohortFactsRepository } from '../../../domain/ports/ranking-cohort-facts.port'
import { RankingCohortFactsUnavailableError } from '../../../domain/profile/ranking-cohort-facts.errors'
import type { Database } from './db'
import { readSubjectFinancialFactsOn } from './subject-financial-facts.reader'

/** Uma fotografia readonly e um único prazo para todo o batch, sem renovar por alvo. */
export class DrizzleRankingCohortFactsRepository implements RankingCohortFactsRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: RankingCohortFactsRequest): Promise<RankingCohortFacts> {
    const started = this.clock().getTime(),
      request = RankingCohortFactsRequestSchema.parse(input),
      deadline = Math.min(started + 2000, Date.parse(request.window.validUntil))
    let last = started,
      closed = false
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (
        closed ||
        ![started, at, deadline].every(Number.isFinite) ||
        Date.parse(request.window.checkedAt) > started ||
        at < last ||
        at >= deadline
      ) {
        closed = true
        throw new RankingCohortFactsUnavailableError()
      }
      last = at
      return at
    }
    assertCurrent()
    try {
      const frame = await this.db.transaction(
        async (tx) => {
          const beforeSql = async () => {
            const remaining = Math.max(1, Math.floor(deadline - assertCurrent()))
            await tx.execute(
              sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
            )
            assertCurrent()
          }
          const records: Array<RankingCohortFacts['records'][number]> = []
          for (const target of request.targets) {
            const result = await readSubjectFinancialFactsOn(tx, target, beforeSql)
            assertCurrent()
            records.push({ target, result })
          }
          assertCurrent()
          return RankingCohortFactsSchema.parse({
            source: 'auth-ranking-cohort-facts-v1',
            request,
            records,
            checkedAt: request.window.checkedAt,
            validUntil: new Date(deadline).toISOString(),
            snapshotHash: sha256Hex(canonicalRankingCohortFacts({ request, records })),
          })
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      assertCurrent()
      return frame
    } catch {
      closed = true
      throw new RankingCohortFactsUnavailableError()
    }
  }
}

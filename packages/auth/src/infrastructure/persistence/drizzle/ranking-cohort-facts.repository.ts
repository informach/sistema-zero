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
import { readLearnerFamilyOrigin } from './learner-legacy-origin-facts'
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
            let qualified: RankingCohortFacts['records'][number]['result'] = result
            if (
              result.state === 'observed' &&
              result.lifecycle.kind === 'learner_profile' &&
              result.lifecycle.profile?.creatorAccountSnapshotId === null &&
              result.lifecycle.profile.registrationKind !== 'unproven'
            ) {
              const custody = result.lifecycle.profile.custody
              const familyId = custody?.kind === 'family_account' ? custody.familyId : null
              if (familyId) {
                const family = await readLearnerFamilyOrigin(tx, familyId, beforeSql)
                if (!family || !['active', 'recovery_pending'].includes(family.state))
                  throw new RankingCohortFactsUnavailableError()
              }
              qualified = {
                ...result,
                financialOrigin: {
                  state: 'known',
                  kind: 'profile_allocation',
                  accountId: null,
                  familyId,
                },
              }
            }
            records.push({ target, result: qualified })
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

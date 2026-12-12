import { createAuthorityWindow } from '@sistemazero/core/contracts'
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
import { readNativeFamilyProfileIds } from './native-family-profile'
import { readSubjectFinancialFactsOn } from './subject-financial-facts.reader'

/** Uma fotografia readonly e um único prazo para todo o batch, sem renovar por alvo. */
export class DrizzleRankingCohortFactsRepository implements RankingCohortFactsRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: RankingCohortFactsRequest): Promise<RankingCohortFacts> {
    const request = RankingCohortFactsRequestSchema.parse(input),
      window = createAuthorityWindow({
        clock: this.clock,
        parent: request.window,
        unavailable: () => new RankingCohortFactsUnavailableError(),
      }),
      assertCurrent = window.current
    assertCurrent()
    try {
      const frame = await this.db.transaction(
        async (tx) => {
          const beforeSql = async () => {
            const remaining = window.remainingMs()
            await tx.execute(
              sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
            )
            assertCurrent()
          }
          const records: Array<RankingCohortFacts['records'][number]> = []
          const nativeProfiles = await readNativeFamilyProfileIds(
            tx,
            request.targets.flatMap((target) =>
              target.identity.kind === 'learner_profile' ? [target.identity.profileId] : [],
            ),
            beforeSql,
          )
          for (const target of request.targets) {
            const result = await readSubjectFinancialFactsOn(tx, target, beforeSql)
            assertCurrent()
            let qualified: RankingCohortFacts['records'][number]['result'] = result
            if (
              result.state === 'observed' &&
              result.lifecycle.kind === 'learner_profile' &&
              result.lifecycle.profile &&
              (result.lifecycle.profile.creatorAccountSnapshotId === null ||
                nativeProfiles.has(result.lifecycle.profileId)) &&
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
            validUntil: window.validUntil,
            snapshotHash: sha256Hex(canonicalRankingCohortFacts({ request, records })),
          })
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      assertCurrent()
      return frame
    } catch {
      throw new RankingCohortFactsUnavailableError()
    }
  }
}

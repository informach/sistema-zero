import { sql } from 'drizzle-orm'
import {
  type CohortScope,
  CohortScopeSchema,
  type CurrentCohortEvidence,
  type CurrentCohortWindow,
} from '../../../domain/gamification/current-cohort'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { GamificationCohortRepository } from '../../../domain/ports/gamification-cohort.port'
import type { Database } from './db'
import {
  type CohortDomainOriginsReader,
  type CohortReadTransaction,
  captureGamificationCohortOn,
  withQualifiedGamificationCohortOn,
} from './gamification-cohort-read'

/** Preparado: o construtor exige o leitor real de proveniência; nunca liga por default ou222. */
export class DrizzleGamificationCohortRepository implements GamificationCohortRepository {
  constructor(
    private readonly db: Database,
    private readonly origins: CohortDomainOriginsReader,
  ) {}
  private async run<T>(
    window: CurrentCohortWindow,
    work: (tx: CohortReadTransaction, beforeSql: () => Promise<void>) => Promise<T>,
  ) {
    window.assertCurrent()
    try {
      const result = await this.db.transaction(
        async (tx) => {
          const beforeSql = async () => {
            const remaining = window.remainingMs
            await tx.execute(
              sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
            )
            window.assertCurrent()
          }
          const value = await work(tx, beforeSql)
          window.assertCurrent()
          return value
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      window.assertCurrent()
      return result
    } catch (error) {
      if (error instanceof LearningSubjectClassificationRequiredError) throw error
      return window.fail()
    }
  }
  capture(input: CohortScope, window: CurrentCohortWindow) {
    const scope = CohortScopeSchema.parse(input)
    if (scope.audience !== (window.viewer.identity.kind === 'adult_account' ? 'adult' : 'kids'))
      return window.fail()
    return this.run(window, (tx, beforeSql) =>
      captureGamificationCohortOn(tx, scope, window, this.origins, beforeSql),
    )
  }
  readQualified(evidence: CurrentCohortEvidence) {
    return this.run(evidence.window, (tx, beforeSql) =>
      withQualifiedGamificationCohortOn(
        tx,
        evidence,
        this.origins,
        beforeSql,
        async (facts) => facts,
      ),
    )
  }
}

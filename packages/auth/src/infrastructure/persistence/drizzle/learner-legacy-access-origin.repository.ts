import {
  type LearnerLegacyAccessOriginRequest,
  LearnerLegacyAccessOriginRequestSchema,
  type LearnerLegacyAccessOriginScope,
  LearnerLegacyAccessOriginScopeSchema,
} from '@sistemazero/core/learning-identity/legacy-access-origin'
import { sql } from 'drizzle-orm'
import type { LearnerLegacyAccessOriginRepository } from '../../../domain/ports/learner-legacy-access-origin.port'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import type { Database } from './db'
import { readLearnerLegacyOriginContext } from './learner-legacy-access-origin-context'
import { isSqlWindowFailure } from './sql-window-failure'
import type { SupportSessionValidator } from './support-study-scope'

/** Estudo e origem financeira V1 factual no mesmo snapshot; nenhum criador/delegador vira licença. */
export class DrizzleLearnerLegacyAccessOriginRepository
  implements LearnerLegacyAccessOriginRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    /** Suporte na área da criança (08/12/2026): a régua da sessão `kids.support`. */
    private readonly support?: SupportSessionValidator,
  ) {}
  async read(input: LearnerLegacyAccessOriginRequest): Promise<LearnerLegacyAccessOriginScope> {
    const request = LearnerLegacyAccessOriginRequestSchema.parse(input),
      start = this.clock().getTime()
    if (!Number.isFinite(start)) throw new StudyAuthorityUnavailableError()
    let deadline = start + 2_000
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (!Number.isFinite(at) || at < start || at >= deadline)
        throw new StudyAuthorityUnavailableError()
      return at
    }
    try {
      const result = await this.db.transaction(
        async (tx) => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${deadline - assertCurrent()}ms`},true)`,
          )
          const at = new Date(start),
            scope = await readLearnerLegacyOriginContext(
              tx,
              request.actor,
              at,
              async (validUntil) => {
                if (validUntil) deadline = Math.min(deadline, validUntil.getTime())
                assertCurrent()
              },
              this.support,
            )
          let output: LearnerLegacyAccessOriginScope
          // O contrato V1 não representa alocação. Não projetar o responsável atual como pagador.
          if (scope && !scope.requiresProfileAllocation) {
            output = LearnerLegacyAccessOriginScopeSchema.parse({
              state: 'resolved',
              request,
              identity: scope.identity,
              authorizationVersion: scope.authorizationVersion,
              family: scope.family,
              checkedAt: at.toISOString(),
              validUntil: new Date(deadline).toISOString(),
            })
          } else output = LearnerLegacyAccessOriginScopeSchema.parse({ state: 'denied', request })
          assertCurrent()
          return output
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      assertCurrent()
      return result
    } catch (cause) {
      if (isSqlWindowFailure(cause)) throw new StudyAuthorityUnavailableError()
      throw cause
    }
  }
}

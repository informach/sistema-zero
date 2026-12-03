import {
  canonicalPensaParticipantFacts,
  type PensaParticipantFacts,
  type PensaParticipantFactsRequest,
  PensaParticipantFactsRequestSchema,
  PensaParticipantFactsSchema,
} from '@sistemazero/core/pensa-participant-facts'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import type { PensaParticipantFactsRepository } from '../../../domain/ports/pensa-participant-facts.port'
import { PensaParticipantFactsUnavailableError } from '../../../domain/profile/pensa-participant-facts.errors'
import type { Database } from './db'
import { readSubjectFinancialFactsOn } from './subject-financial-facts.reader'

/** Não autentica terceiro, inventa Study ou concede projeto; o chamador comprova aceite próprio. */
export class DrizzlePensaParticipantFactsRepository implements PensaParticipantFactsRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: PensaParticipantFactsRequest): Promise<PensaParticipantFacts> {
    const request = PensaParticipantFactsRequestSchema.parse(input),
      started = this.clock().getTime(),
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
        throw new PensaParticipantFactsUnavailableError()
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
          const result = await readSubjectFinancialFactsOn(tx, request.target, beforeSql)
          assertCurrent()
          return PensaParticipantFactsSchema.parse({
            source: 'auth-pensa-participant-facts-v1',
            request,
            result,
            checkedAt: request.window.checkedAt,
            validUntil: new Date(deadline).toISOString(),
            snapshotHash: sha256Hex(canonicalPensaParticipantFacts({ request, result })),
          })
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      assertCurrent()
      return frame
    } catch {
      closed = true
      throw new PensaParticipantFactsUnavailableError()
    }
  }
}

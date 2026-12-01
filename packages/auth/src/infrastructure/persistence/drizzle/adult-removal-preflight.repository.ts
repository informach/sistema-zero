import {
  type AdultRemovalPreflight,
  AdultRemovalPreflightFactsSchema,
  type AdultRemovalPreflightRequest,
  AdultRemovalPreflightRequestSchema,
  AdultRemovalPreflightSchema,
  canonicalAdultRemovalPreflight,
} from '@sistemazero/core/account-removal'
import { ForbiddenError } from '@sistemazero/core/http'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import type { AdultRemovalPreflightRepository } from '../../../domain/ports/adult-removal-preflight.port'
import { AdultRemovalPreflightUnavailableError } from '../../../domain/user/adult-removal-preflight.errors'
import { adultRemovalInventoryDocument } from './adult-removal-inventory'
import type { Database } from './db'
import { isSqlWindowFailure } from './sql-window-failure'
import { readCurrentStaffSession } from './staff-session-state'

/** Actual Auth relations only: no locks, materialization, account suspension or deletion. */
export class DrizzleAdultRemovalPreflightRepository implements AdultRemovalPreflightRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: AdultRemovalPreflightRequest): Promise<AdultRemovalPreflight> {
    const request = AdultRemovalPreflightRequestSchema.parse(input),
      started = this.clock().getTime()
    let deadline = started + 2000
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (
        !Number.isFinite(started) ||
        !Number.isFinite(at) ||
        !Number.isFinite(deadline) ||
        at < started ||
        at >= deadline
      )
        throw new AdultRemovalPreflightUnavailableError()
      return at
    }
    assertCurrent()
    try {
      return await this.db.transaction(
        async (tx) => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          const operator = await readCurrentStaffSession(tx, request, new Date(started))
          if (operator?.role !== 'superadmin')
            throw new ForbiddenError('Este inventário exige sessão própria atual de superadmin.')
          deadline = Math.min(deadline, operator.expiresAt.getTime())
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
          const document = adultRemovalInventoryDocument(request.target.accountId, {
              kind: 'page',
              cursors: request.cursors,
              limit: request.limit,
            }),
            [row] = await tx.execute<{ facts: unknown }>(
              sql`select ${document} || jsonb_build_object('operator',jsonb_build_object('userId',${request.actor.userId}::uuid,'role','superadmin','userVersion',${operator.version}::int)) as facts`,
            )
          if (!row) throw new AdultRemovalPreflightUnavailableError()
          const facts = AdultRemovalPreflightFactsSchema.safeParse(row.facts)
          if (!facts.success) throw new AdultRemovalPreflightUnavailableError()
          const parsed = AdultRemovalPreflightSchema.safeParse({
            source: 'auth-adult-removal-preflight-v1',
            request,
            facts: facts.data,
            checkedAt: new Date(started).toISOString(),
            validUntil: new Date(deadline).toISOString(),
            snapshotHash: sha256Hex(canonicalAdultRemovalPreflight({ request, facts: facts.data })),
          })
          if (!parsed.success) throw new AdultRemovalPreflightUnavailableError()
          assertCurrent()
          return parsed.data
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
    } catch (cause) {
      if (isSqlWindowFailure(cause)) throw new AdultRemovalPreflightUnavailableError()
      throw cause
    }
  }
}

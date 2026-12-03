import {
  type OwnRegularSessionRequest,
  OwnRegularSessionRequestSchema,
  type OwnRegularSessionScope,
  OwnRegularSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { sql } from 'drizzle-orm'
import { OwnRegularSessionUnavailableError } from '../../../domain/account-session/errors'
import type { OwnRegularSessionRepository } from '../../../domain/ports/own-regular-session.port'
import type { Database } from './db'
import { readCurrentRegularSession } from './regular-session-state'
import { isSqlWindowFailure } from './sql-window-failure'

/** Identidade factual da conta regular própria; nunca emite licença ou sessão infantil. */
export class DrizzleOwnRegularSessionRepository implements OwnRegularSessionRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(input: OwnRegularSessionRequest): Promise<OwnRegularSessionScope> {
    const request = OwnRegularSessionRequestSchema.parse(input),
      started = this.clock().getTime()
    if (!Number.isFinite(started)) throw new OwnRegularSessionUnavailableError()
    let deadline = started + 2000
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (!Number.isFinite(at) || at < started || at >= deadline)
        throw new OwnRegularSessionUnavailableError()
      return at
    }
    try {
      return await this.db.transaction(
        async (tx) => {
          const remaining = deadline - assertCurrent()
          await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true)`)
          const row = await readCurrentRegularSession(tx, request, new Date(started))
          let result: OwnRegularSessionScope
          if (row) {
            deadline = Math.min(deadline, row.expiresAt.getTime())
            result = OwnRegularSessionScopeSchema.parse({
              state: 'resolved',
              request,
              accountId: request.actor.userId,
              role: row.role,
              userVersion: row.version,
              checkedAt: new Date(started).toISOString(),
              validUntil: new Date(deadline).toISOString(),
            })
          } else result = OwnRegularSessionScopeSchema.parse({ state: 'denied', request })
          assertCurrent()
          return result
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
    } catch (cause) {
      if (isSqlWindowFailure(cause)) throw new OwnRegularSessionUnavailableError()
      throw cause
    }
  }
}

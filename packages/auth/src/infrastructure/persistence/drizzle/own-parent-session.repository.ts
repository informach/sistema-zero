import {
  type OwnParentSessionRequest,
  OwnParentSessionRequestSchema,
  type OwnParentSessionScope,
  OwnParentSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { sql } from 'drizzle-orm'
import { OwnParentSessionUnavailableError } from '../../../domain/account-session/errors'
import type { OwnParentSessionRepository } from '../../../domain/ports/own-parent-session.port'
import type { Database } from './db'
import { readCurrentParentSession } from './parent-session-state'
import { isSqlWindowFailure } from './sql-window-failure'

/** Identidade parental factual sem exigir criança, licença, principal financeiro ou guarda fictícia. */
export class DrizzleOwnParentSessionRepository implements OwnParentSessionRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(input: OwnParentSessionRequest): Promise<OwnParentSessionScope> {
    const request = OwnParentSessionRequestSchema.parse(input),
      started = this.clock().getTime()
    if (!Number.isFinite(started)) throw new OwnParentSessionUnavailableError()
    let deadline = started + 2000
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (!Number.isFinite(at) || at < started || at >= deadline)
        throw new OwnParentSessionUnavailableError()
      return at
    }
    try {
      return await this.db.transaction(
        async (tx) => {
          const remaining = deadline - assertCurrent()
          await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true)`)
          const row = await readCurrentParentSession(
            tx,
            request.actor.userId,
            request.actor.sessionId,
            new Date(started),
          )
          let result: OwnParentSessionScope
          if (row && row.authenticatedAt <= Math.floor(started / 1000)) {
            deadline = Math.min(deadline, Date.parse(row.expiresAt))
            result = OwnParentSessionScopeSchema.parse({
              state: 'resolved',
              request,
              accountId: request.actor.userId,
              authorizationVersion: row.actor.authorizationVersion,
              checkedAt: new Date(started).toISOString(),
              validUntil: new Date(deadline).toISOString(),
            })
          } else result = OwnParentSessionScopeSchema.parse({ state: 'denied', request })
          assertCurrent()
          return result
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
    } catch (cause) {
      if (isSqlWindowFailure(cause)) throw new OwnParentSessionUnavailableError()
      throw cause
    }
  }
}

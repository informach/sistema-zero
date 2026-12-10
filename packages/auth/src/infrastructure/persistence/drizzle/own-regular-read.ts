import { UnauthorizedError } from '@sistemazero/core/http'
import { sql } from 'drizzle-orm'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import type { Database } from './db'
import { readCurrentRegularSession } from './regular-session-state'
import { isSqlWindowFailure } from './sql-window-failure'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export type OwnRegularReadWindow = {
  now: Date
  narrow(until: Date | null): void
  budget(): Promise<void>
  validUntil(): string
}

/** Uma sessão própria atual, um retrato RR e o mesmo prazo de2s até depois do commit. */
export async function readForOwnRegularSession<T>(
  db: Database,
  clock: () => Date,
  actor: RegularSessionActor,
  read: (tx: Transaction, window: OwnRegularReadWindow) => Promise<T>,
): Promise<T> {
  const now = clock()
  const start = now.getTime()
  let last = start
  let deadline = start + 2000
  const current = () => {
    const at = clock().getTime()
    if (![start, at, deadline].every(Number.isFinite) || at < last || at >= deadline)
      throw new FamilyAuthorityUnavailableError()
    last = at
    return at
  }
  const narrow = (until: Date | null) => {
    if (until) deadline = Math.min(deadline, until.getTime())
    current()
  }
  current()
  try {
    const result = await db.transaction(
      async (tx) => {
        const budget = async () => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, Math.floor(deadline - current()))}ms`},true)`,
          )
          current()
        }
        await budget()
        const session = await readCurrentRegularSession(tx, { actor }, now)
        if (
          !session ||
          session.app === 'escola' ||
          (session.authenticatedAt && session.authenticatedAt > now)
        )
          throw new UnauthorizedError('Entre novamente na sua conta.')
        narrow(session.expiresAt)
        const value = await read(tx, {
          now,
          narrow,
          budget,
          validUntil: () => {
            current()
            return new Date(deadline).toISOString()
          },
        })
        current()
        return value
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    current()
    return result
  } catch (cause) {
    if (isSqlWindowFailure(cause)) throw new FamilyAuthorityUnavailableError()
    throw cause
  }
}

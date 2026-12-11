import {
  type AuthorityWindow,
  type AuthorityWindowClock,
  createAuthorityWindow,
} from '@sistemazero/core/contracts'
import { sql } from 'drizzle-orm'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import type { Database } from './db'
import { isSqlWindowFailure } from './sql-window-failure'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export type AuthReadWindow = {
  now: Date
  narrow(until: Date | null): void
  budget(): Promise<void>
  validUntil(): string
}

/** Um snapshot RR, orçamento SQL restante e prazo monotônico de2s até depois do commit. */
export async function readAuthSnapshot<T>(
  db: Database,
  clock: () => Date,
  read: (tx: Transaction, window: AuthReadWindow) => Promise<T>,
  originalWindow?: AuthorityWindow | AuthorityWindowClock,
): Promise<T> {
  const window =
    originalWindow && 'current' in originalWindow
      ? originalWindow
      : createAuthorityWindow({
          clock,
          unavailable: () => new FamilyAuthorityUnavailableError(),
          ...(originalWindow ? { parent: originalWindow } : {}),
        })
  const now = new Date(window.openedAt)
  window.current()
  try {
    const result = await db.transaction(
      async (tx) => {
        const budget = async () => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${window.remainingMs()}ms`},true)`,
          )
          window.current()
        }
        await budget()
        const value = await read(tx, {
          now,
          narrow: window.narrow,
          budget,
          validUntil: () => {
            window.current()
            return window.validUntil
          },
        })
        window.current()
        return value
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    window.current()
    return result
  } catch (cause) {
    if (isSqlWindowFailure(cause)) throw new FamilyAuthorityUnavailableError()
    throw cause
  }
}

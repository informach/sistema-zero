import { AuthorityWindowSchema } from '@sistemazero/core/contracts'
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
  originalWindow?: { checkedAt: string; validUntil: string },
): Promise<T> {
  const now = clock(),
    start = now.getTime()
  const original = originalWindow ? AuthorityWindowSchema.parse(originalWindow) : null
  let last = start,
    deadline = Math.min(start + 2000, original ? Date.parse(original.validUntil) : Infinity)
  const current = () => {
    const at = clock().getTime()
    if (
      ![start, at, deadline].every(Number.isFinite) ||
      (original && Date.parse(original.checkedAt) > start) ||
      at < last ||
      at >= deadline
    )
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

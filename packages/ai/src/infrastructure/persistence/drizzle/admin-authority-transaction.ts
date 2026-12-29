import { sql } from 'drizzle-orm'
import {
  AiAdminAuthorityUnavailableError,
  type CurrentAiAdminAuthority,
} from '../../../domain/current-admin-authority'
import type { Database } from './db'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type ReadExecutor = Pick<Database, 'select' | 'execute'>

export async function aiAdminBeforeSql(tx: Tx, authority: CurrentAiAdminAuthority) {
  const remaining = authority.remainingMs()
  await tx.execute(
    sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
  )
  authority.assertCurrent()
}
export async function aiAdminFinalGuard(tx: Tx, authority: CurrentAiAdminAuthority) {
  await aiAdminBeforeSql(tx, authority)
  const [row] = await tx.execute<{ current: boolean }>(
    sql`select clock_timestamp()<${authority.validUntil}::timestamptz as current`,
  )
  if (!row?.current) throw new AiAdminAuthorityUnavailableError()
  authority.assertCurrent()
}
export async function aiAdminRead<T>(
  db: Database,
  authority: CurrentAiAdminAuthority | undefined,
  work: (tx: ReadExecutor, beforeSql: () => Promise<void>) => Promise<T>,
): Promise<T> {
  if (!authority) return work(db, async () => {})
  authority.assertCurrent()
  try {
    const result = await db.transaction(
      async (tx) => {
        const before = () => aiAdminBeforeSql(tx, authority)
        await before()
        const value = await work(tx, before)
        await aiAdminFinalGuard(tx, authority)
        return value
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    authority.assertCurrent()
    return result
  } catch {
    throw new AiAdminAuthorityUnavailableError()
  }
}

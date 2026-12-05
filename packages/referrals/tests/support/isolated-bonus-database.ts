import postgres from 'postgres'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'

export interface IsolatedBonusDatabase extends DbConnection {
  readonly url: string
}

/** The supplied test URL is an administrative connection only; it receives no migration/data. */
export async function createIsolatedBonusDatabase(baseUrl: string): Promise<IsolatedBonusDatabase> {
  const base = new URL(baseUrl)
  if (
    !['postgres:', 'postgresql:'].includes(base.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) ||
    base.search ||
    base.hash
  ) {
    throw new Error('Bonus SQL fixtures require an explicit local PostgreSQL URL without overrides')
  }
  const name = `fam38_bonus_${crypto.randomUUID().replaceAll('-', '')}`
  const ownsName = () => /^fam38_bonus_[0-9a-f]{32}$/.test(name)
  if (!ownsName()) throw new Error('Invalid owned bonus database name')
  const owned = new URL(base)
  owned.pathname = `/${name}`
  const admin = postgres(base.toString(), { max: 1, onnotice() {} })
  let connection: DbConnection | undefined
  let created = false
  let closed = false
  const close = async () => {
    if (closed) return
    closed = true
    const failures: unknown[] = []
    try {
      await connection?.close()
    } catch (error) {
      failures.push(error)
    }
    try {
      if (created) {
        if (!ownsName() || owned.pathname !== `/${name}`)
          throw new Error('Bonus database ownership changed')
        await admin.unsafe(`drop database if exists "${name}" with (force)`)
      }
    } catch (error) {
      failures.push(error)
    }
    try {
      await admin.end({ timeout: 2 })
    } catch (error) {
      failures.push(error)
    }
    if (failures.length) throw new AggregateError(failures, 'Owned bonus database cleanup failed')
  }
  try {
    await admin.unsafe(`create database "${name}"`)
    created = true
    connection = createDbConnection(owned.toString(), { max: 8 })
    return { db: connection.db, sql: connection.sql, url: owned.toString(), close }
  } catch (error) {
    await close()
    throw error
  }
}

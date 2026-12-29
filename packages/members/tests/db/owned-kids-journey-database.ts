import { randomUUID } from 'node:crypto'
import postgres from 'postgres'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  kidsJourneyTestTarget,
  openKidsJourneyTestDatabase,
  waitForKidsJourneyTestDatabaseDisconnect,
} from './kids-journey-database'

/** Fresh owned GUID, including migration seeds. No TRUNCATE/delete of immutable historical facts. */
export async function openOwnedKidsJourneyTestDatabase(
  raw: string,
): Promise<DbConnection & { readonly url: string }> {
  const target = kidsJourneyTestTarget(raw),
    name = `kids_journey_owned_${randomUUID().replaceAll('-', '')}`
  if (!/^kids_journey_owned_[0-9a-f]{32}$/.test(name)) throw new Error('Nome descartável inválido.')
  target.pathname = '/postgres'
  const admin = postgres(target.toString(), { max: 1, onnotice: () => {} })
  let created = false,
    connection: DbConnection | null = null,
    closed = false
  const cleanup = async () => {
    if (closed) return
    try {
      await connection?.close()
      if (created) {
        const databaseUrl = new URL(target)
        databaseUrl.pathname = `/${name}`
        await waitForKidsJourneyTestDatabaseDisconnect(databaseUrl.toString())
        await admin.unsafe(`drop database "${name}"`)
      }
    } finally {
      closed = true
      await admin.end({ timeout: 2 })
    }
  }
  try {
    await admin.unsafe(`create database "${name}"`)
    created = true
    target.pathname = `/${name}`
    connection = await openKidsJourneyTestDatabase(target.toString())
    return { db: connection.db, sql: connection.sql, close: cleanup, url: target.toString() }
  } catch (error) {
    await cleanup()
    throw error
  }
}

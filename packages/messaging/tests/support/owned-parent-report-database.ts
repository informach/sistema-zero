import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'

/** Só um banco GUID criado por esta fixture é migrado/removido; URL base fornece o servidor local. */
export async function openParentReportDatabase(raw: string): Promise<DbConnection> {
  const target = new URL(raw)
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname))
    throw new Error('O teste exige PostgreSQL local.')
  const name = `messaging_parent_test_${randomUUID().replaceAll('-', '')}`
  if (!/^messaging_parent_test_[0-9a-f]{32}$/.test(name)) throw new Error('Nome GUID inválido.')
  target.pathname = '/postgres'
  const admin = postgres(target.toString(), { max: 1, onnotice: () => {} })
  let connection: DbConnection | undefined,
    created = false,
    closed = false
  const close = async () => {
    if (closed) return
    closed = true
    const errors: unknown[] = []
    try {
      await connection?.close()
    } catch (error) {
      errors.push(error)
    }
    if (created)
      try {
        await admin.unsafe(`drop database "${name}"`)
      } catch (error) {
        errors.push(error)
      }
    try {
      await admin.end({ timeout: 3 })
    } catch (error) {
      errors.push(error)
    }
    if (errors.length)
      throw new AggregateError(errors, 'Falha na limpeza do banco GUID de relatório.')
  }
  try {
    await admin.unsafe(`create database "${name}"`)
    created = true
    target.pathname = `/${name}`
    connection = createDbConnection(target.toString(), { max: 5 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsSchema: 'drizzle',
      migrationsTable: 'messaging_migrations',
    })
    return { db: connection.db, sql: connection.sql, close }
  } catch (error) {
    try {
      await close()
    } catch (cleanup) {
      throw new AggregateError([error, cleanup], 'Falha de setup e limpeza GUID.')
    }
    throw error
  }
}

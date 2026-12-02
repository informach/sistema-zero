import { setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { assertAuthMigrationLineage, ensureProfileRequestIndexes } from './migration-operations'

/** Official Drizzle migrator and online indexes share one process/session and deployment lock. */
export async function migrateAuthDatabase(databaseUrl: string) {
  if (!databaseUrl) throw new Error('DATABASE_URL é obrigatória para a migração do Auth.')
  const sql = postgres(databaseUrl, {
    max: 1,
    connect_timeout: 5,
    max_lifetime: 0,
    connection: { lock_timeout: '5000ms', statement_timeout: '120000ms' },
  })
  let locked = false
  try {
    const deadline = performance.now() + 120_000
    while (!locked) {
      // A blocking advisory SELECT retains a snapshot and can deadlock CREATE INDEX CONCURRENTLY.
      // Each try ends its statement before waiting; no idle transaction/snapshot survives the poll.
      const [attempt] = await sql<{ acquired: boolean }[]>`
        select pg_try_advisory_lock(hashtextextended('auth-deployment-migrations-v1',0)) as acquired`
      locked = attempt?.acquired === true
      if (!locked) {
        if (performance.now() >= deadline)
          throw new Error(
            'Outro migrador Auth mantém a trava de implantação; nenhuma migração iniciada.',
          )
        await setTimeout(100)
      }
    }
    await assertAuthMigrationLineage(sql)
    await migrate(drizzle(sql), {
      migrationsFolder: fileURLToPath(
        new URL('../src/infrastructure/persistence/drizzle/migrations', import.meta.url),
      ),
      migrationsTable: 'auth_migrations',
      migrationsSchema: 'drizzle',
    })
    await ensureProfileRequestIndexes(sql)
    console.log('Auth: schema migrado e índices operacionais válidos.')
  } finally {
    try {
      if (locked)
        await sql`select pg_advisory_unlock(hashtextextended('auth-deployment-migrations-v1',0))`
    } finally {
      await sql.end({ timeout: 5 })
    }
  }
}

if (import.meta.main) await migrateAuthDatabase(Bun.env.DATABASE_URL ?? '')

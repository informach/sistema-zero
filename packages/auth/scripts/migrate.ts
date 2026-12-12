import { setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import {
  assertAuthMigrationLineage,
  ensureLearnerRemovalConsensusIndex,
  ensureProfileMergeHistoryIndex,
  ensureProfileRequestIndexes,
} from './migration-operations'

/** Official Drizzle migrator and online indexes share one process/session and deployment lock. */
export async function migrateAuthDatabase(databaseUrl: string) {
  if (!databaseUrl) throw new Error('DATABASE_URL é obrigatória para a migração do Auth.')
  let locked = false
  let closing = false
  let connectionLost = false
  let terminated: Promise<void> | null = null
  const sql = postgres(databaseUrl, {
    max: 1,
    connect_timeout: 5,
    max_lifetime: 0,
    connection: {
      lock_timeout: 5000,
      statement_timeout: 120000,
      application_name: 'sistema-zero-auth-migrator',
    },
    onclose: () => {
      if (closing || connectionLost) return
      connectionLost = true
      // A lost session also loses its advisory lock. End the pool permanently;
      // postgres-js must not reconnect and continue later phases without that lock.
      terminated = sql.end({ timeout: 0 })
    },
  })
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
    if (connectionLost) throw new Error('Sessão de migração perdida; reinicie o comando completo.')
    await ensureLearnerRemovalConsensusIndex(sql, true)
    if (connectionLost) throw new Error('Sessão de migração perdida; reinicie o comando completo.')
    await migrate(drizzle(sql), {
      migrationsFolder: fileURLToPath(
        new URL('../src/infrastructure/persistence/drizzle/migrations', import.meta.url),
      ),
      migrationsTable: 'auth_migrations',
      migrationsSchema: 'drizzle',
    })
    if (connectionLost) throw new Error('Sessão de migração perdida; reinicie o comando completo.')
    await ensureProfileRequestIndexes(sql)
    if (connectionLost) throw new Error('Sessão de migração perdida; reinicie o comando completo.')
    await ensureProfileMergeHistoryIndex(sql)
    if (connectionLost) throw new Error('Sessão de migração perdida; reinicie o comando completo.')
    await ensureLearnerRemovalConsensusIndex(sql)
    console.log('Auth: schema migrado e índices operacionais válidos.')
  } finally {
    try {
      if (locked && !connectionLost)
        await sql`select pg_advisory_unlock(hashtextextended('auth-deployment-migrations-v1',0))`
    } finally {
      closing = true
      await (terminated ?? sql.end({ timeout: 5 }))
    }
  }
}

if (import.meta.main) await migrateAuthDatabase(Bun.env.DATABASE_URL ?? '')

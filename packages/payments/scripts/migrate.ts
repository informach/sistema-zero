import { setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { ensurePaymentsOnlineIndexes } from './online-indexes'

/**
 * `db:migrate` do Payments (preDeploy do Railway): as migrations do Drizzle (o mesmo journal
 * `drizzle.payments_migrations` do `drizzle-kit migrate`) e, depois, os índices de tabela grande
 * com CREATE INDEX CONCURRENTLY (`online-indexes.ts`), numa sessão só e sob a trava de implantação.
 * Molde: `packages/auth/scripts/migrate.ts`.
 */
export async function migratePaymentsDatabase(databaseUrl: string) {
  if (!databaseUrl) throw new Error('DATABASE_URL é obrigatória para a migração do Payments.')
  let locked = false
  let closing = false
  let connectionLost = false
  let terminated: Promise<void> | null = null
  const sql = postgres(databaseUrl, {
    max: 1,
    connect_timeout: 5,
    max_lifetime: 0,
    onnotice: () => undefined,
    connection: {
      lock_timeout: 5000,
      // CREATE INDEX CONCURRENTLY numa tabela grande pode levar minutos.
      statement_timeout: 900000,
      application_name: 'sistema-zero-payments-migrator',
    },
    onclose: () => {
      if (closing || connectionLost) return
      connectionLost = true
      // A sessão perdida perde a trava: não seguir para as fases seguintes sem ela.
      terminated = sql.end({ timeout: 0 })
    },
  })
  try {
    const deadline = performance.now() + 120_000
    while (!locked) {
      // Tentativa curta (sem SELECT bloqueante: um snapshot vivo trava o CONCURRENTLY).
      const [attempt] = await sql<{ acquired: boolean }[]>`
        select pg_try_advisory_lock(hashtextextended('payments-deployment-migrations-v1',0)) as acquired`
      locked = attempt?.acquired === true
      if (!locked) {
        if (performance.now() >= deadline)
          throw new Error(
            'Outro migrador do Payments mantém a trava de implantação; nenhuma migração iniciada.',
          )
        await setTimeout(100)
      }
    }
    await migrate(drizzle(sql), {
      migrationsFolder: fileURLToPath(
        new URL('../src/infrastructure/persistence/drizzle/migrations', import.meta.url),
      ),
      migrationsTable: 'payments_migrations',
      migrationsSchema: 'drizzle',
    })
    if (connectionLost) throw new Error('Sessão de migração perdida; reinicie o comando completo.')
    await ensurePaymentsOnlineIndexes(sql)
    if (connectionLost) throw new Error('Sessão de migração perdida; reinicie o comando completo.')
    console.log('Payments: schema migrado e índices de tabela grande válidos.')
  } finally {
    try {
      if (locked && !connectionLost)
        await sql`select pg_advisory_unlock(hashtextextended('payments-deployment-migrations-v1',0))`
    } finally {
      closing = true
      await (terminated ?? sql.end({ timeout: 5 }))
    }
  }
}

if (import.meta.main) await migratePaymentsDatabase(Bun.env.DATABASE_URL ?? '')

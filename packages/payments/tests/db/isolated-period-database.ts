import { randomUUID } from 'node:crypto'
import postgres from 'postgres'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'

/** Queue assertions need a private database, not a package-wide consumer-filtered fixture. */
export async function openIsolatedPeriodDatabase(baseUrl: string) {
  const url = new URL(baseUrl)
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['127.0.0.1', 'localhost'].includes(url.hostname) ||
    !url.port
  )
    throw new Error('A prova de fila exige PostgreSQL local identificado')
  const name = `payments_period_${randomUUID().replaceAll('-', '')}`
  if (!/^payments_period_[0-9a-f]{32}$/.test(name)) throw new Error('Nome do banco inválido')
  url.pathname = '/postgres'
  const admin = postgres(url.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
  try {
    await admin.unsafe(`create database "${name}"`)
  } catch (error) {
    await admin.end({ timeout: 2 })
    throw error
  }
  url.pathname = `/${name}`
  const connection = createDbConnection(url.toString(), { max: 5 })
  return {
    connection,
    async close() {
      try {
        await connection.close()
        // O Postgres tira a sessão encerrada do pg_stat_activity alguns milissegundos depois do
        // fim da conexão: espera até 5 s antes de concluir que ainda há alguém conectado.
        let connected = -1
        for (let attempt = 0; attempt < 50; attempt++) {
          const [row] =
            await admin`select count(*)::int as n from pg_stat_activity where datname=${name}`
          connected = row?.n ?? -1
          if (connected === 0) break
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
        if (connected !== 0) throw new Error('Banco próprio ainda conectado; sem drop forçado')
        await admin.unsafe(`drop database "${name}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
    },
  }
}

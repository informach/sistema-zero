/**
 * MP-61: o ensaio integral da virada da regra de hospedagem (jogos INDIVIDUAIS do Mural) num
 * Postgres LOCAL descartável. Nunca aponte para a staging ou a produção: a URL precisa ser de
 * loopback, e o comando cria um banco novo `mp61_ensaio_*`, aplica o histórico real do Members e
 * do Hub, semeia a cópia representativa (ids sintéticos), ensaia e apaga o banco no fim.
 *
 *   MP_REHEARSAL_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/postgres \
 *   MP_REHEARSAL_OUTPUT_DIRECTORY=./.cache/mp61 \
 *   [MP_REHEARSAL_VOLUME=200] [MP_REHEARSAL_BATCH_SIZE=10] [MP_REHEARSAL_NOW=2027-01-01T00:00:00Z] \
 *     bun --no-env-file scripts/multiplayer/rehearse-migration.ts
 *
 * Saída: `ensaio-regra-hospedagem-<carimbo>.json` e `.md` (criação exclusiva); código 1 se alguma
 * prova do ensaio falhou.
 */
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'
import { migrateMembersTestDatabase } from '../tests/db/members-test-migrations'
import {
  rehearsalFailures,
  rehearsalMarkdown,
  rehearseHostingRuleMigration,
} from './hosting-rule-rehearsal'

/** Só Postgres local: o ensaio cria e apaga um banco inteiro. */
export function rehearsalServerUrl(raw: string): URL {
  const url = new URL(raw)
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  )
    throw new Error('O ensaio só roda num Postgres local descartável (loopback).')
  return url
}

/** Cria o banco do ensaio já migrado (Members e Hub). Quem chama apaga com `drop()`. */
export async function createRehearsalDatabase(serverUrl: string) {
  const url = rehearsalServerUrl(serverUrl)
  const name = `mp61_ensaio_${randomUUID().replaceAll('-', '')}`
  url.pathname = '/postgres'
  const server = postgres(url.toString(), { max: 1, connect_timeout: 5, onnotice: () => {} })
  await server.unsafe(`create database "${name}"`)
  url.pathname = `/${name}`
  const drop = async () => {
    try {
      await server.unsafe(`drop database if exists "${name}" with (force)`)
    } finally {
      await server.end({ timeout: 2 })
    }
  }
  const connection = createDbConnection(url.toString(), { max: 2 })
  try {
    await migrateMembersTestDatabase(connection)
    await migrate(connection.db, {
      migrationsFolder: join(
        import.meta.dir,
        '../../hub/src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
  } catch (error) {
    await connection.close()
    await drop()
    throw error
  }
  await connection.close()
  return { url: url.toString(), name, drop }
}

export async function main() {
  const server = process.env.MP_REHEARSAL_DATABASE_URL
  const output = process.env.MP_REHEARSAL_OUTPUT_DIRECTORY
  if (!server || !output)
    throw new Error('Defina MP_REHEARSAL_DATABASE_URL e MP_REHEARSAL_OUTPUT_DIRECTORY.')
  const now = new Date(process.env.MP_REHEARSAL_NOW ?? Date.now())
  if (!Number.isFinite(now.getTime())) throw new Error('MP_REHEARSAL_NOW inválido.')
  const database = await createRehearsalDatabase(server)
  const ledgerDirectory = await mkdtemp(join(tmpdir(), 'mp61-livro-'))
  try {
    const report = await rehearseHostingRuleMigration({
      url: database.url,
      ledgerDirectory,
      now,
      volume: Number(process.env.MP_REHEARSAL_VOLUME ?? 200),
      batchSize: Number(process.env.MP_REHEARSAL_BATCH_SIZE ?? 10),
    })
    const directory = resolve(output)
    await mkdir(directory, { recursive: true })
    const base = join(
      directory,
      `ensaio-regra-hospedagem-${now.toISOString().replace(/[:.]/g, '-')}`,
    )
    await writeFile(`${base}.json`, `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' })
    await writeFile(`${base}.md`, `${rehearsalMarkdown(report)}\n`, { flag: 'wx' })
    console.log(`Ensaio gravado: ${base}.json e .md`)
    console.log(rehearsalMarkdown(report))
    const failures = rehearsalFailures(report)
    if (failures.length) {
      console.error(`O ensaio reprovou: ${failures.join('; ')}`)
      process.exitCode = 1
    }
  } finally {
    await rm(ledgerDirectory, { recursive: true, force: true })
    await database.drop()
  }
}

if (import.meta.main) await main()

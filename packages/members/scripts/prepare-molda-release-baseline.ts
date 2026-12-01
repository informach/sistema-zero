/**
 * Somente GitHub/Postgres descartável: reproduz as releases históricas até0177
 * com o migrador oficial. Agrupar toda a história numa transação única usa
 * valores de enum antes do commit da release que os criou. Nenhum arquivo
 * canônico ou recibo de migração é alterado/inventado por esta preparação.
 * O incremento0178 e sua repetição rodam depois pelo db:migrate normal.
 */
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'

const url = process.env.DATABASE_URL
if (!url || process.env.GITHUB_ACTIONS !== 'true')
  throw Error('A preparação exige GitHub Actions e banco descartável explícito.')
const parsed = new URL(url)
if (
  !['localhost', '127.0.0.1'].includes(parsed.hostname) ||
  parsed.pathname !== '/molda_release_test'
)
  throw Error('Banco fora do escopo descartável molda_release_test.')
const source = resolve(import.meta.dir, '../src/infrastructure/persistence/drizzle/migrations')
const journal = JSON.parse(readFileSync(resolve(source, 'meta/_journal.json'), 'utf8')) as {
  entries: { idx: number; when: number; tag: string; breakpoints: boolean }[]
}
if (journal.entries.at(-1)?.tag !== '0178_molda_lesson') throw Error('Histórico inesperado.')
const folder = mkdtempSync(resolve(tmpdir(), 'sz-molda-release-baseline-'))
mkdirSync(resolve(folder, 'meta'))
const sql = postgres(url, { max: 1, onnotice: () => {} })
try {
  const [state] = await sql`select to_regclass('drizzle.members_migrations') as journal`
  if (state?.journal) throw Error('O banco descartável precisa começar vazio.')
  const baseline = journal.entries.slice(0, -1)
  for (const [index, entry] of baseline.entries()) {
    copyFileSync(resolve(source, entry.tag + '.sql'), resolve(folder, entry.tag + '.sql'))
    writeFileSync(
      resolve(folder, 'meta/_journal.json'),
      JSON.stringify({ ...journal, entries: baseline.slice(0, index + 1) }),
    )
    await migrate(drizzle(sql), { migrationsFolder: folder, migrationsTable: 'members_migrations' })
  }
  const [last] =
    await sql`select hash, created_at from drizzle.members_migrations order by created_at desc limit 1`
  if (Number(last?.created_at) !== baseline.at(-1)?.when) throw Error('Baseline incompleta.')
  console.log(
    JSON.stringify({ baseline: baseline.at(-1)?.tag, migrationsApplied: baseline.length }),
  )
} finally {
  await sql.end({ timeout: 3 })
}

/**
 * Preflight somente leitura do journal Members (gate de `reconciliacao-journal-members.md`).
 *
 * O `drizzle-kit migrate` aplica só as migrations cujo `when` é MAIOR que a maior marca já
 * gravada em `drizzle.members_migrations`. Uma migration do repositório com `when` abaixo dessa
 * marca, e cujo hash não está gravado, é pulada em silêncio. Este script compara o journal do
 * pacote com o histórico real do banco e sai com código 2 quando algo seria pulado ou quando o
 * banco tem migrations que o repositório não conhece (por exemplo, a `177` da main na produção).
 *
 * Nada é escrito: a transação é `READ ONLY`. Uso (de `packages/members`):
 *   bun run db:journal-preflight --environment staging
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postgres from 'postgres'
import { z } from 'zod'

export type JournalEntry = { idx: number; tag: string; when: number }
export type AppliedMigration = { hash: string; createdAt: number }
export type JournalPreflight = {
  watermark: number | null
  appliedKnown: number
  pending: JournalEntry[]
  wouldSkip: JournalEntry[]
  unknownApplied: AppliedMigration[]
  ok: boolean
}

/** Classificação pura: mesma regra do migrador (`watermark < when` aplica). */
export function classifyJournal(
  entries: readonly (JournalEntry & { hash: string })[],
  applied: readonly AppliedMigration[],
): JournalPreflight {
  const watermark = applied.length ? Math.max(...applied.map((row) => row.createdAt)) : null
  const appliedHashes = new Set(applied.map((row) => row.hash))
  const journalHashes = new Set(entries.map((entry) => entry.hash))
  const pending: JournalEntry[] = []
  const wouldSkip: JournalEntry[] = []
  let appliedKnown = 0
  for (const { hash, ...entry } of entries) {
    if (appliedHashes.has(hash)) appliedKnown++
    else if (watermark === null || entry.when > watermark) pending.push(entry)
    else wouldSkip.push(entry)
  }
  const unknownApplied = applied.filter((row) => !journalHashes.has(row.hash))
  return {
    watermark,
    appliedKnown,
    pending,
    wouldSkip,
    unknownApplied,
    ok: wouldSkip.length === 0 && unknownApplied.length === 0,
  }
}

const MIGRATIONS = join(import.meta.dir, '../src/infrastructure/persistence/drizzle/migrations')

export function readJournal(folder = MIGRATIONS) {
  const journal = z
    .object({
      entries: z.array(z.object({ idx: z.number().int(), tag: z.string(), when: z.number() })),
    })
    .parse(JSON.parse(readFileSync(join(folder, 'meta/_journal.json'), 'utf8')))
  return journal.entries.map((entry) => ({
    idx: entry.idx,
    tag: entry.tag,
    when: entry.when,
    // O migrador do Drizzle grava o sha256 do arquivo inteiro, como texto.
    hash: createHash('sha256')
      .update(readFileSync(join(folder, `${entry.tag}.sql`)).toString())
      .digest('hex'),
  }))
}

function parseEnvironment(args: string[]) {
  if (args.length !== 2 || args[0] !== '--environment')
    throw new Error('Use --environment local|staging|production.')
  const target = z.enum(['local', 'staging', 'production']).parse(args[1])
  const databaseUrl = z
    .url()
    .refine((raw) => ['postgres:', 'postgresql:'].includes(new URL(raw).protocol))
    .parse(process.env.DATABASE_URL)
  const host = new URL(databaseUrl).hostname
  if (target === 'local') {
    if (!['localhost', '127.0.0.1', '[::1]'].includes(host) || process.env.RAILWAY_ENVIRONMENT_NAME)
      throw new Error('O alvo local exige PostgreSQL local fora dos ambientes Railway.')
  } else if (process.env.RAILWAY_ENVIRONMENT_NAME !== target)
    throw new Error('O ambiente declarado difere dos metadados do ambiente Railway.')
  return { target, databaseUrl }
}

async function main() {
  const { target, databaseUrl } = parseEnvironment(process.argv.slice(2))
  const entries = readJournal()
  const sql = postgres(databaseUrl, { max: 1, onnotice: () => {} })
  try {
    const applied = await sql.begin(async (tx) => {
      await tx`set transaction isolation level repeatable read read only`
      const [exists] = await tx<{ present: boolean }[]>`
        select to_regclass('drizzle.members_migrations') is not null as present`
      if (!exists?.present) return []
      const rows = await tx<{ hash: string; created_at: string }[]>`
        select hash, created_at::text as created_at from drizzle.members_migrations`
      return rows.map((row) => ({ hash: row.hash, createdAt: Number(row.created_at) }))
    })
    const result = classifyJournal(entries, applied)
    console.log(
      JSON.stringify({
        environment: target,
        noMutation: true,
        journalEntries: entries.length,
        appliedRows: applied.length,
        ...result,
      }),
    )
    if (!result.ok) process.exitCode = 2
  } finally {
    await sql.end()
  }
}

if (import.meta.main)
  void main().catch((error) => {
    console.error(
      JSON.stringify({
        error: 'MEMBERS_JOURNAL_PREFLIGHT_FAILED',
        message: error instanceof Error ? error.message.slice(0, 200) : 'UNEXPECTED_ERROR',
      }),
    )
    process.exitCode = 1
  })

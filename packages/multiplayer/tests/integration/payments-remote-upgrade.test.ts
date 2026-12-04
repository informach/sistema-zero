import { expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import manifest from '../../../../docs/qa/multiplayer/migration-sources-familia-20261203/manifest.json'
import { DrizzleCreditApplicationRepository } from '../../../payments/src/infrastructure/persistence/drizzle/credit-application.repository'
import { createDbConnection } from '../../../payments/src/infrastructure/persistence/drizzle/db'
import { migrate } from '../../../payments/tests/drizzle-migrator'
import { createMultiplayerRig } from '../helpers/rig'

const folder = resolve(
  import.meta.dir,
  '../../../payments/src/infrastructure/persistence/drizzle/migrations',
)
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
async function removeOwnedPrefix(prefix: string) {
  if (!prefix.startsWith(join(tmpdir(), 'sz-mp-payments-')))
    throw new Error('Diretório temporário fora do prefixo próprio.')
  await rm(prefix, { recursive: true })
}

test('um banco com o journal remoto já aplicado recebe todos os deltas financeiros sem perder crédito', async () => {
  const rig = await createMultiplayerRig({ isolatedDatabase: true })
  let close: (() => Promise<void>) | undefined
  let ownedPrefix: string | undefined
  try {
    const connection = createDbConnection(rig.db.databaseUrl, { max: 1 })
    close = connection.close
    const prefix = await mkdtemp(join(tmpdir(), 'sz-mp-payments-'))
    ownedPrefix = prefix
    const remote = manifest.packages.payments.preservedRemoteJournal
    await mkdir(join(prefix, 'meta'))
    await Bun.write(join(prefix, 'meta/_journal.json'), JSON.stringify(remote))
    for (const entry of remote.entries) {
      const bytes = await Bun.file(join(folder, `${entry.tag}.sql`)).bytes()
      expect(sha(bytes)).toBe(
        manifest.packages.payments.preservedRemoteSqlSha256[
          entry.tag as keyof typeof manifest.packages.payments.preservedRemoteSqlSha256
        ],
      )
      await Bun.write(join(prefix, `${entry.tag}.sql`), bytes)
    }
    const options = { migrationsTable: 'payments_migrations', migrationsSchema: 'drizzle' }
    await migrate(connection.db, { ...options, migrationsFolder: prefix })
    const journal = () => connection.sql<{ hash: string; created_at: string }[]>`
      select hash,created_at::text from drizzle.payments_migrations order by created_at`
    const before = await journal()
    expect(before).toHaveLength(remote.entries.length)
    const [missing] = await connection.sql`
      select to_regclass('payments.entitlement_source_heads')::text as name`
    expect(missing?.name).toBeNull()
    const [index] = await connection.sql`
      select to_regclass('payments.credit_ledger_account_created_idx')::text as name`
    expect(index?.name).toBe('payments.credit_ledger_account_created_idx')
    const accountId = randomUUID()
    const credits = new DrizzleCreditApplicationRepository(connection.db)
    await credits.issue(
      { consumerId: 'funnel', accountId, amountCents: 2700, reference: 'upgrade-fixture' },
      new Date(),
    )
    const balance = await credits.accountSummary(accountId)

    await migrate(connection.db, { ...options, migrationsFolder: folder })
    const expected = await Bun.file(join(folder, 'meta/_journal.json')).json()
    const after = await journal()
    expect(after.slice(0, before.length)).toEqual(before)
    expect(after).toHaveLength(expected.entries.length)
    for (const [i, entry] of expected.entries.entries()) {
      expect(after[i]?.hash).toBe(sha(await Bun.file(join(folder, `${entry.tag}.sql`)).bytes()))
      expect(after[i]?.created_at).toBe(String(entry.when))
    }
    const [installed] = await connection.sql`
      select to_regclass('payments.entitlement_source_heads')::text as name`
    expect(installed?.name).toBe('payments.entitlement_source_heads')
    const guards = await connection.sql<{ tgname: string }[]>`
      select tgname from pg_trigger where tgrelid='payments.entitlement_source_heads'::regclass
      and not tgisinternal order by tgname`
    expect(guards.map((guard) => guard.tgname)).toContain('entitlement_source_head_guard')
    expect(await credits.accountSummary(accountId)).toEqual(balance)
    await migrate(connection.db, { ...options, migrationsFolder: folder })
    expect(await journal()).toEqual(after)
  } finally {
    try {
      await close?.()
    } finally {
      try {
        await rig.dispose()
      } finally {
        if (ownedPrefix) await removeOwnedPrefix(ownedPrefix)
      }
    }
  }
}, 60_000)

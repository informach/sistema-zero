import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { join, resolve } from 'node:path'
import manifest from '../../../../docs/qa/multiplayer/migration-sources-familia-20261203/manifest.json'
import { DrizzleCreditApplicationRepository } from '../../../payments/src/infrastructure/persistence/drizzle/credit-application.repository'
import { createDbConnection } from '../../../payments/src/infrastructure/persistence/drizzle/db'
import { migrate } from '../../../payments/tests/drizzle-migrator'
import { publishedOwnerPrefix, migrationSha as sha } from '../helpers/published-owner-prefix'
import { createMultiplayerRig } from '../helpers/rig'

const folder = resolve(
  import.meta.dir,
  '../../../payments/src/infrastructure/persistence/drizzle/migrations',
)
test('um banco com o journal remoto já aplicado recebe todos os deltas financeiros sem perder crédito', async () => {
  const rig = await createMultiplayerRig({ isolatedDatabase: true })
  let close: (() => Promise<void>) | undefined
  let ownedPrefix: Awaited<ReturnType<typeof publishedOwnerPrefix>> | undefined
  try {
    const connection = createDbConnection(rig.db.databaseUrl, { max: 1 })
    close = connection.close
    ownedPrefix = await publishedOwnerPrefix('payments', folder, manifest.packages.payments)
    const prefix = ownedPrefix.directory
    const remote = manifest.packages.payments.preservedRemoteJournal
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
    const exclusionId = randomUUID()
    await connection.sql`insert into payments.metrics_exclusions
      (id,account_user_id,reason,marked_by_user_id,marked_by_name)
      values(${exclusionId},${accountId},'Ensaio descartável de atualização',${randomUUID()},'Prova descartável')`
    const exclusions =
      () => connection.sql`select to_jsonb(item) as payload from payments.metrics_exclusions item
      where id=${exclusionId}`
    const originalExclusions = await exclusions()
    expect(originalExclusions).toHaveLength(1)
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
    expect(await exclusions()).toEqual(originalExclusions)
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
    expect(await exclusions()).toEqual(originalExclusions)
  } finally {
    try {
      await close?.()
    } finally {
      try {
        await rig.dispose()
      } finally {
        await ownedPrefix?.close()
      }
    }
  }
}, 60_000)

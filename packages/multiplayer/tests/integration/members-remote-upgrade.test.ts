import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { join, resolve } from 'node:path'
import manifest from '../../../../docs/qa/multiplayer/migration-sources-familia-20261203/manifest.json'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { migrate } from '../../../members/tests/drizzle-migrator'
import { migrationSha, publishedOwnerPrefix } from '../helpers/published-owner-prefix'
import { createMultiplayerRig } from '../helpers/rig'

const folder = resolve(
  import.meta.dir,
  '../../../members/src/infrastructure/persistence/drizzle/migrations',
)
test('Members publicado recebe o delta completo e preserva os dados editoriais e o journal remoto', async () => {
  const rig = await createMultiplayerRig({ isolatedDatabase: true })
  let connection: ReturnType<typeof createDbConnection> | undefined
  let prefix: Awaited<ReturnType<typeof publishedOwnerPrefix>> | undefined
  try {
    connection = createDbConnection(rig.db.databaseUrl, { max: 1 })
    prefix = await publishedOwnerPrefix('members', folder, manifest.packages.members)
    const options = { migrationsTable: 'members_migrations', migrationsSchema: 'drizzle' }
    // Actual historical releases committed enum additions before later SQL used their values.
    // Replay those committed prefixes with the real owner migrator, not one giant fresh tx.
    const remote = manifest.packages.members.preservedRemoteJournal
    for (let count = 1; count <= remote.entries.length; count++) {
      await prefix.setLength(count)
      await migrate(connection.db, { ...options, migrationsFolder: prefix.directory })
    }
    const sql = connection.sql
    const journal = () => sql<{ hash: string; created_at: string }[]>`
      select hash,created_at::text from drizzle.members_migrations order by created_at`
    const before = await journal()
    expect(before).toHaveLength(remote.entries.length)
    const [absent] =
      await sql`select to_regclass('members.studio_publication_subject_bindings')::text as name`
    expect(absent?.name).toBeNull()
    const itemId = randomUUID()
    await sql`insert into members.editorial_items(id,kind,title,created_by_user_id,created_by_name)
      values(${itemId},'curso','Curso editorial mantido',${randomUUID()},'Prova descartável')`
    const original =
      await sql`select to_jsonb(item) as payload from members.editorial_items item where id=${itemId}`
    await migrate(connection.db, { ...options, migrationsFolder: folder })
    const expected = await Bun.file(join(folder, 'meta/_journal.json')).json()
    const after = await journal()
    expect(after.slice(0, before.length)).toEqual(before)
    expect(after).toHaveLength(expected.entries.length)
    for (const [index, entry] of expected.entries.entries()) {
      expect(after[index]?.hash).toBe(
        migrationSha(await Bun.file(join(folder, `${entry.tag}.sql`)).bytes()),
      )
      expect(after[index]?.created_at).toBe(String(entry.when))
    }
    expect(
      await sql`select to_jsonb(item) as payload from members.editorial_items item where id=${itemId}`,
    ).toEqual(original)
    const [installed] =
      await sql`select to_regclass('members.studio_publication_subject_bindings')::text as name`
    expect(installed?.name).toBe('members.studio_publication_subject_bindings')
    const [financial] =
      await sql`select to_regclass('members.financial_entitlement_source_heads')::text as name`
    expect(financial?.name).toBe('members.financial_entitlement_source_heads')
    await migrate(connection.db, { ...options, migrationsFolder: folder })
    expect(await journal()).toEqual(after)
    expect(
      await sql`select to_jsonb(item) as payload from members.editorial_items item where id=${itemId}`,
    ).toEqual(original)
  } finally {
    try {
      await connection?.close()
    } finally {
      try {
        await rig.dispose()
      } finally {
        await prefix?.close()
      }
    }
  }
}, 60_000)

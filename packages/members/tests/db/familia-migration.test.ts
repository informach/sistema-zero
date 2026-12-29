import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { readMemberJournalSnapshot } from '../../scripts/journal-historical-facts'
import {
  readHistoricalArchiveProofs,
  reconcileHistoricalJournal,
} from '../../scripts/journal-historical-lineage'
import { readJournal } from '../../scripts/journal-preflight'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const folder = join(import.meta.dir, '../../src/infrastructure/persistence/drizzle/migrations')
const entries = readJournal(folder)
const archives = readHistoricalArchiveProofs()
async function check(connection: DbConnection) {
  return reconcileHistoricalJournal({
    entries,
    archives,
    ...(await readMemberJournalSnapshot(connection.sql)),
  })
}

// Somente o banco descartável criado pelo helper. Nenhum ajuste no boot ou nas migrations publicadas.
test.skipIf(!accessRightsDatabaseUrl)(
  'Família: o histórico c2daf84 exige reconciliar doze arquivos antes do migrador oficial',
  async () => {
    const database = await openAccessRightsDatabase(accessRightsDatabaseUrl, {
      beforeTag: '0177_parent_controls',
      async run(connection) {
        const apply = async (path: string, when: number, expected: string) => {
          const raw = readFileSync(path, 'utf8')
          const hash = createHash('sha256').update(raw).digest('hex')
          expect(hash).toBe(expected)
          await connection.sql.begin(async (tx) => {
            for (const command of raw.split('--> statement-breakpoint'))
              if (command.trim()) await tx.unsafe(command)
            await tx`insert into drizzle.members_migrations(hash,created_at) values(${hash},${when})`
          })
        }
        // 0177 da produção é idêntica em bytes à 0184. A 0178 veio de outra sequência.
        await apply(
          join(folder, '0184_certificate_workload.sql'),
          1796067137600,
          'd3a454a6de42f718ad80e805ac3aa805523742ba04ec441c9b4a8890f679b3e6',
        )
        await apply(
          join(import.meta.dir, '../../scripts/journal-history/0178-molda-production.sql.raw'),
          1796110731368,
          'cfd7250ab7e06d3e4c365f1034c3d8bd34b7f8f918fa2a7a21e4d4af8ebccdb3',
        )
        const before = await check(connection)
        expect(before.ok).toBe(false)
        expect(before.wouldSkip.map((row) => row.idx)).toEqual([
          177, 178, 179, 180, 181, 182, 183, 185, 186, 187, 188, 189,
        ])
        const direct = migrate(connection.db, {
          migrationsFolder: folder,
          migrationsTable: 'members_migrations',
        })
        await expect(direct).rejects.toThrow(/access_grant_sources/)
        expect(await check(connection)).toEqual(before)
        for (const entry of entries)
          if (before.wouldSkip.some((m) => m.idx === entry.idx)) {
            await apply(join(folder, `${entry.tag}.sql`), entry.when, entry.hash)
          }
        const ready = await check(connection)
        expect(ready.ok).toBe(true)
        expect(ready.pending[0]?.idx).toBe(190)
      },
    })
    try {
      // O helper já rodou o migrador oficial duas vezes.
      const after = await check(database.connection)
      expect(after.ok).toBe(true)
      expect(after.pending).toHaveLength(0)
      expect(after.appliedKnown).toBe(entries.length)
      expect(after.recognized.map((r) => r.id)).toEqual(['0178-production-molda'])
      const [facts] = await database.connection.sql`select count(*)::int as rows,
      to_regclass('members.access_grant_sources') is not null and
      to_regclass('members.profile_allocations') is not null and
      to_regclass('members.access_rights_operations') is not null as ready
      from drizzle.members_migrations`
      expect(facts).toEqual({ rows: entries.length + 1, ready: true })
    } finally {
      await database.close()
    }
  },
  60000,
)

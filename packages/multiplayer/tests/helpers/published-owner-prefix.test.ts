import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import manifest from '../../../../docs/qa/multiplayer/migration-sources-familia-20261203/manifest.json'
import { publishedOwnerPrefix } from './published-owner-prefix'

test('os históricos publicados de Members e Payments mantêm os nomes originais com hífen', async () => {
  for (const owner of ['members', 'payments'] as const) {
    const folder = resolve(
      import.meta.dir,
      `../../../${owner}/src/infrastructure/persistence/drizzle/migrations`,
    )
    const prefix = await publishedOwnerPrefix(owner, folder, manifest.packages[owner])
    try {
      const journal = await Bun.file(resolve(prefix.directory, 'meta/_journal.json')).json()
      expect(journal).toEqual(manifest.packages[owner].preservedRemoteJournal)
      for (const entry of journal.entries.filter((entry: { tag: string }) =>
        entry.tag.includes('-'),
      )) {
        expect(await Bun.file(resolve(prefix.directory, `${entry.tag}.sql`)).text()).toBe(
          await Bun.file(resolve(folder, `${entry.tag}.sql`)).text(),
        )
      }
    } finally {
      await prefix.close()
    }
  }
})

test('um nome publicado inválido não pode escapar do diretório temporário próprio', async () => {
  for (const tag of [
    '../escape',
    '0001_../../escape',
    '0001_/absolute',
    '0001_\\escape',
    '0001_name.sql',
  ]) {
    const source = manifest.packages.members
    await expect(
      publishedOwnerPrefix('members', '', {
        ...source,
        preservedRemoteJournal: {
          ...source.preservedRemoteJournal,
          entries: [{ ...source.preservedRemoteJournal.entries[0]!, tag }],
        },
      }),
    ).rejects.toThrow('Nome de migration inválido.')
  }
})

test('nenhum arquivo é copiado sem um hash publicado completo', async () => {
  const source = manifest.packages.members
  const first = source.preservedRemoteJournal.entries[0]!
  for (const hashes of [{}, { [first.tag]: 'incompleto' }]) {
    await expect(
      publishedOwnerPrefix('members', '', {
        ...source,
        preservedRemoteSqlSha256: hashes,
        preservedRemoteJournal: { ...source.preservedRemoteJournal, entries: [first] },
      }),
    ).rejects.toThrow('Hash publicado da migration ausente ou inválido.')
  }
})

import { expect } from 'bun:test'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'

interface PublishedJournal {
  version: string
  dialect: string
  entries: readonly {
    idx: number
    version: string
    when: number
    tag: string
    breakpoints: boolean
  }[]
}
export const migrationSha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

/** File I/O only: the caller keeps its owner's real connection and migrator. */
export async function publishedOwnerPrefix(
  owner: 'members' | 'payments',
  folder: string,
  source: {
    preservedRemoteJournal: PublishedJournal
    preservedRemoteSqlSha256: Readonly<Record<string, string>>
  },
) {
  const prefix = `sz-mp-history-${owner}-`
  const directory = await mkdtemp(join(tmpdir(), prefix))
  const close = async () => {
    const target = resolve(directory)
    if (dirname(target) !== resolve(tmpdir()) || !basename(target).startsWith(prefix))
      throw new Error('Diretório temporário fora do prefixo próprio.')
    await rm(target, { recursive: true })
  }
  const remote = source.preservedRemoteJournal
  async function setLength(count: number) {
    if (!Number.isInteger(count) || count < 0 || count > remote.entries.length)
      throw new Error('Prefixo fora do histórico publicado.')
    await Bun.write(
      join(directory, 'meta/_journal.json'),
      JSON.stringify({ ...remote, entries: remote.entries.slice(0, count) }),
    )
  }
  try {
    await mkdir(join(directory, 'meta'))
    for (const entry of remote.entries) {
      if (!/^\d{4}_[a-z0-9_-]+$/.test(entry.tag)) throw new Error('Nome de migration inválido.')
      const expected = source.preservedRemoteSqlSha256[entry.tag]
      if (typeof expected !== 'string' || !/^[a-f0-9]{64}$/.test(expected))
        throw new Error('Hash publicado da migration ausente ou inválido.')
      const bytes = await Bun.file(join(folder, `${entry.tag}.sql`)).bytes()
      expect(migrationSha(bytes)).toBe(expected)
      await Bun.write(join(directory, `${entry.tag}.sql`), bytes)
    }
    await setLength(remote.entries.length)
    return { directory, setLength, close }
  } catch (error) {
    try {
      await close()
    } catch (cleanup) {
      throw new AggregateError([error, cleanup], 'Falha ao preparar e remover o prefixo próprio.')
    }
    throw error
  }
}

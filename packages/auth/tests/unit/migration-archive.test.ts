import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { SUPERSEDED_AUTH_MIGRATIONS } from '../../scripts/migration-operations'

const evidence = new URL('../../../../docs/implantacao/fase-1/evidencias/p1-02/', import.meta.url)
const artifacts = [
  '0049_cold_forgotten_one.sql',
  '0049_snapshot.json.raw',
  '0050_snapshot.json.raw',
  '0050_stale_bulldozer.sql',
  '_journal.json.raw',
] as const

test('originais arquivados conservam os bytes e hashes da cadeia publicada substituída', async () => {
  const manifest = z
    .object({
      sourceCommit: z.literal('b6b74f23361c4941f89429d696ec9461a5906db8'),
      sha256: z.record(z.string(), z.string().regex(/^[a-f0-9]{64}$/)),
    })
    .parse(
      JSON.parse(
        await readFile(
          fileURLToPath(new URL('auth-0049-0050-original-sha256.json', evidence)),
          'utf8',
        ),
      ),
    )
  expect(Object.keys(manifest.sha256).sort()).toEqual([...artifacts].sort())
  for (const name of artifacts) {
    const bytes = await readFile(
      fileURLToPath(new URL(`auth-0049-0050-original/${name}`, evidence)),
    )
    const expected = manifest.sha256[name]
    if (!expected) throw new Error(`Hash do original ausente: ${name}`)
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(expected)
  }
  for (const migration of SUPERSEDED_AUTH_MIGRATIONS)
    expect(manifest.sha256[`${migration.tag}.sql`]).toBe(migration.hash)
})

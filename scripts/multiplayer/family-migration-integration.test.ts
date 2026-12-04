import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import sourceManifest from '../../docs/qa/multiplayer/migration-sources-familia-20261203/manifest.json'

const root = resolve(import.meta.dir, '../..')
const sha256 = (value: Uint8Array) => createHash('sha256').update(value).digest('hex')

for (const [pkg, evidence] of Object.entries(sourceManifest.packages)) {
  test(`${pkg}: published remote SQL and journal remain unchanged before the local integration`, async () => {
    const folder = resolve(root, evidence.path)
    const current = await Bun.file(resolve(folder, 'meta/_journal.json')).json()
    const prefix = evidence.preservedRemoteJournal.entries
    expect(current.entries.slice(0, prefix.length)).toEqual(prefix)
    for (const entry of prefix) {
      const sql = await Bun.file(resolve(folder, `${entry.tag}.sql`)).bytes()
      expect(sha256(sql)).toBe(
        evidence.preservedRemoteSqlSha256[
          entry.tag as keyof typeof evidence.preservedRemoteSqlSha256
        ],
      )
    }
    let priorTime = Math.max(...prefix.map((entry) => entry.when))
    for (let i = prefix.length; i < current.entries.length; i++) {
      expect(current.entries[i].idx).toBe(i)
      expect(current.entries[i].when).toBeGreaterThan(priorTime)
      priorTime = current.entries[i].when
    }
    const activeSql = (await readdir(folder)).filter((name) => name.endsWith('.sql')).sort()
    expect(activeSql).toEqual(
      current.entries.map((entry: { tag: string }) => `${entry.tag}.sql`).sort(),
    )
  })

  test(`${pkg}: archived local SQL is exact and every custom guard is reissued unchanged in dependency order`, async () => {
    const current = await Bun.file(resolve(root, evidence.path, 'meta/_journal.json')).json()
    const tags: string[] = current.entries.map((entry: { tag: string }) => entry.tag)
    let previous = tags.indexOf(evidence.generatedDelta.split('/').at(-1)!.slice(0, -4))
    expect(previous).toBe(evidence.preservedRemoteJournal.entries.length)
    for (const entry of evidence.sources) {
      const original = await Bun.file(resolve(root, entry.archive)).bytes()
      expect(sha256(original)).toBe(entry.sha256)
      if ('reissuedAs' in entry) {
        const target = entry.reissuedAs
        if (typeof target !== 'string') throw new Error('Custom migration target missing')
        expect(await Bun.file(resolve(root, target)).bytes()).toEqual(original)
        const position = tags.indexOf(target.split('/').at(-1)!.slice(0, -4))
        expect(position).toBe(previous + 1)
        previous = position
      }
    }
    if ('additionalCustomMigrations' in evidence) {
      for (const entry of evidence.additionalCustomMigrations) {
        const sql = await Bun.file(resolve(root, entry.path)).bytes()
        expect(sha256(sql)).toBe(entry.sha256)
        const position = tags.indexOf(entry.path.split('/').at(-1)!.slice(0, -4))
        expect(position).toBe(previous + 1)
        previous = position
      }
    }
    expect(previous).toBe(tags.length - 1)
  })
}

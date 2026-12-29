import { expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'

test('rotas Next não usam nomes diferentes no mesmo segmento dinâmico', async () => {
  const files = await readdir(new URL('../src/app/', import.meta.url), { recursive: true })
  const names = new Map<string, string>(),
    conflicts = new Set<string>()
  for (const file of files) {
    if (!/(?:^|[\\/])(?:page|route)\.(?:tsx?|jsx?)$/.test(file)) continue
    const segments = file.split(/[\\/]/).slice(0, -1),
      prefix: string[] = []
    for (const segment of segments) {
      const optional = /^\[\[\.\.\.([^\]]+)\]\]$/.exec(segment)
      const dynamic = /^\[(\.\.\.)?([^\]]+)\]$/.exec(segment)
      const slug = optional?.[1] ?? dynamic?.[2]
      const normalized = optional ? '[[...]]' : dynamic ? (dynamic[1] ? '[...]' : '[]') : segment
      prefix.push(normalized)
      if (!slug) continue
      const key = prefix.join('/'),
        previous = names.get(key)
      if (previous && previous !== slug)
        conflicts.add(`${key}: ${[previous, slug].sort().join(' | ')}`)
      else names.set(key, slug)
    }
  }
  expect([...conflicts].sort()).toEqual([])
})

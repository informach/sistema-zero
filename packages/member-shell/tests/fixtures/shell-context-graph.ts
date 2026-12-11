import assert from 'node:assert/strict'
import { readFileSync, realpathSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const repository = resolve(import.meta.dirname, '../../../..').replaceAll('\\', '/')
const entry =
  process.argv[2] === 'full' ? '../../src/index.ts' : '../../src/server/shell-context.ts'
const pending = [resolve(import.meta.dirname, entry)]
const seen = new Set<string>()
const ts = new Bun.Transpiler({ loader: 'ts' })
const tsx = new Bun.Transpiler({ loader: 'tsx' })
while (pending.length) {
  const path = pending.pop()
  if (!path || seen.has(path)) continue
  seen.add(path)
  const normalized = path.replaceAll('\\', '/')
  assert(
    !normalized.includes('/member-shell/src/routes/'),
    `Handler no núcleo de leitura: ${normalized}`,
  )
  assert(!normalized.includes('/studio/src/'), `Estúdio no núcleo de leitura: ${normalized}`)
  assert(
    !normalized.includes('/member-shell/src/server/media.ts'),
    `Mídia no núcleo de leitura: ${normalized}`,
  )
  if (!/\.[cm]?[jt]sx?$/.test(path)) continue
  const transpiler = path.endsWith('x') ? tsx : ts
  for (const imported of transpiler.scanImports(readFileSync(path, 'utf8'))) {
    if (!imported.path.startsWith('.') && !imported.path.startsWith('@sistemazero/')) continue
    const next = realpathSync(Bun.resolveSync(imported.path, dirname(path)))
    if (next.replaceAll('\\', '/').startsWith(`${repository}/packages/`)) pending.push(next)
  }
}
assert(seen.size > 20, 'Conferir o grafo real da sessão e dos clientes.')
console.log(JSON.stringify({ kind: 'shell-context-graph', modules: seen.size }))

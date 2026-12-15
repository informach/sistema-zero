import assert from 'node:assert/strict'
import { readFileSync, realpathSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'

// Um compilador por processo: o cache do Bun.build 1.3.11 se corrompe após outra
// compilação na suíte DOM. A prova continua compilando os componentes reais.
const kind = process.argv[2]
assert(
  kind === 'labs' || kind === 'pieces' || kind === 'player',
  'Informe qual bundle público conferir.',
)
const entry =
  kind === 'labs'
    ? 'labs/tool-frame.tsx'
    : kind === 'pieces'
      ? 'pieces/activity-pieces-fields.tsx'
      : 'activity-player.tsx'
const entrypoint = resolve(import.meta.dirname, '../../src/components/activity-library', entry)
const privatePath =
  /activity-labs\/(?:engine\/|editorial\.ts|evaluate\.ts|manifests\.ts|source-contexts\.)|activity-pieces\/(?:editorial|solution|evaluate|verificar|solid-geometry|manifests)\.ts|activity-pieces\/catalogo\/|activity-interactions\/(?:evaluate|pilot|pilot-drafts)\.ts|activity-games\/(?:evaluate|catalog)\.ts|missao-saber\/snapshot\//

if (kind === 'player') {
  // O teste dos fields isolados não vê imports acrescentados pelo shell real. Inspecionar
  // também o grafo bruto impede que tree-shaking esconda uma dependência privada.
  const repository = realpathSync(resolve(import.meta.dirname, '../../../..'))
  const pending = [entrypoint]
  const seen = new Set<string>()
  const ts = new Bun.Transpiler({ loader: 'ts' })
  const tsx = new Bun.Transpiler({ loader: 'tsx' })
  while (pending.length) {
    const path = pending.pop()
    if (!path || seen.has(path)) continue
    seen.add(path)
    assert.equal(
      privatePath.test(path.replaceAll('\\', '/')),
      false,
      `Import privado no player: ${path}`,
    )
    if (!/\.[cm]?[jt]sx?$/.test(path)) continue
    for (const imported of (path.endsWith('x') ? tsx : ts).scanImports(
      readFileSync(path, 'utf8'),
    )) {
      if (!imported.path.startsWith('.') && !imported.path.startsWith('@sistemazero/')) continue
      const next = realpathSync(Bun.resolveSync(imported.path, dirname(path)))
      if (next.startsWith(`${repository}${sep}packages${sep}`)) pending.push(next)
    }
  }
  assert(seen.size > 200, 'A prova deve atravessar o player real, seus schemas e ferramentas.')
}
const build = await Bun.build({
  entrypoints: [entrypoint],
  target: 'browser',
  // Next fornece seus próprios aliases de framework; todo o código do produto é empacotado.
  ...(kind === 'player' ? { external: ['next/*', 'react', 'react-dom', 'react-dom/*'] } : {}),
  minify: true,
  splitting: kind !== 'pieces',
  metafile: true,
})
assert(build.success, build.logs.map(String).join('\n'))
const paths = Object.keys(build.metafile?.inputs ?? {}).map((path) => path.replaceAll('\\', '/'))
assert.equal(
  paths.some((path) => privatePath.test(path)),
  false,
)
assert.equal(
  paths.some((path) => path.includes('/missao-saber/snapshot/')),
  false,
)
if (kind === 'labs') {
  assert(build.outputs.length > 19, 'As famílias visuais precisam continuar sob demanda.')
  const output = (await Promise.all(build.outputs.map((file) => file.text()))).join('\n')
  assert.equal(output.includes('Usar a hipótese somente para n'), false)
  assert.equal(output.includes('Comparar os valores na mesma data'), false)
}
console.log(`activity-bundle-${kind}: ok`)

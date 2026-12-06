import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { minify } from 'terser'
import { collectBundleLicenses } from '../../../scripts/lib/bundle-licenses'

if (Bun.version !== '1.3.11')
  throw new Error('Gere o bootstrap Multiplayer com Bun 1.3.11, como no CI.')

/**
 * Um bootstrap por motor da prévia Multiplayer (`preview/enginePreludes.ts`). Cada um é
 * autossuficiente e carregado só pelo documento daquele motor.
 */
const ENGINES = [
  { id: 'game2d', module: 'game2dBootstrap', install: 'installGame2dMultiplayerBootstrap' },
  { id: 'gamekit', module: 'gameKitBootstrap', install: 'installGameKitMultiplayerBootstrap' },
] as const

const root = fileURLToPath(new URL('../../../', import.meta.url))
const check = process.argv.includes('--check')
const stale: string[] = []
for (const engine of ENGINES) {
  const entry = fileURLToPath(
    new URL(`../src/official-extensions/multiplayer/preview/${engine.module}.ts`, import.meta.url),
  )
  const output = new URL(
    `../src/official-extensions/multiplayer/preview/${engine.module}.generated.json`,
    import.meta.url,
  )
  const content = await bundleEngine(engine, entry)
  if (check) {
    const current = Bun.file(output)
    if (!(await current.exists()) || (await current.text()) !== content) stale.push(engine.module)
  } else await Bun.write(output, content)
}
if (stale.length)
  throw new Error(
    `O bootstrap Multiplayer mudou (${stale.join(', ')}). Rode bun run --cwd packages/studio gen:multiplayer-bootstrap.`,
  )

async function bundleEngine(engine: (typeof ENGINES)[number], entry: string): Promise<string> {
  const entrypoint = `sz-multiplayer-${engine.id}-bootstrap`
  process.chdir(root)
  const built = await Bun.build({
    entrypoints: [entrypoint],
    format: 'iife',
    target: 'browser',
    minify: { syntax: true, whitespace: true, identifiers: false },
    env: 'disable',
    sourcemap: 'none',
    metafile: true,
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'official-multiplayer-bootstrap',
        setup(build) {
          build.onResolve({ filter: new RegExp(`^${entrypoint}$`) }, () => ({
            path: 'entry',
            namespace: 'multiplayer-bootstrap',
          }))
          build.onLoad({ filter: /.*/, namespace: 'multiplayer-bootstrap' }, () => ({
            loader: 'js',
            contents: `import {${engine.install}} from ${JSON.stringify(entry.replaceAll('\\', '/'))};__szInstallMultiplayer=${engine.install};`,
          }))
        },
      },
    ],
  })
  if (!built.success || built.outputs.length !== 1)
    throw new AggregateError(built.logs, 'Não foi possível empacotar o início oficial da partida.')
  const bundled = built.outputs[0]
  if (!bundled) throw new Error('O bootstrap oficial não foi emitido.')
  // Keep Bun's traversal independent of platform-specific identifier assignment; finish with
  // the same deterministic minifier used by the portable Pinta runtime.
  const compact = await minify(await bundled.text(), {
    compress: { passes: 2 },
    mangle: { reserved: ['__szInstallMultiplayer'] },
    format: { ascii_only: true },
  })
  if (!compact.code) throw new Error('O bootstrap oficial ficou vazio ao compactar.')
  const metadata: unknown =
    typeof built.metafile === 'string' ? JSON.parse(built.metafile) : built.metafile
  if (
    !metadata ||
    typeof metadata !== 'object' ||
    !('inputs' in metadata) ||
    !metadata.inputs ||
    typeof metadata.inputs !== 'object'
  )
    throw new Error('O bootstrap precisa conservar o inventário das fontes empacotadas.')
  const inputs = Object.keys(metadata.inputs)
  const forbidden = inputs.find((path) =>
    /(?:packages[/\\](?:members|payments|multiplayer-sim)[/\\]|studio[/\\]src[/\\](?:components|state|studio|blockly)[/\\]|node_modules[/\\](?:react|zustand|blockly|monaco-editor)[/\\])/.test(
      path,
    ),
  )
  if (forbidden)
    throw new Error(
      `O bootstrap infantil não pode carregar editor, servidor ou simulação: ${forbidden}`,
    )
  const licenses = collectBundleLicenses(root, inputs)
  const notices = licenses
    .map(
      (license) =>
        `/*! ${license.nome}@${license.versao}\n${license.texto.replaceAll('*/', '* /')}\n*/`,
    )
    .join('\n')
  const source = `${notices}\n${compact.code}`
  const scan = new Bun.Transpiler({ loader: 'js' }).scan(source)
  if (
    scan.imports.length ||
    source.includes('/@fs/') ||
    source.includes(entry) ||
    // Initial measured baseline: about 444 kB with notices. Individual engine budgets do not change.
    source.length > 450_000
  )
    throw new Error(
      `O bootstrap precisa ser autossuficiente, sem caminhos locais e dentro do orçamento: ${JSON.stringify({ engine: engine.id, characters: source.length, imports: scan.imports, localPath: source.includes(entry) })}`,
    )
  console.log(
    `Bootstrap Multiplayer ${engine.id}: ${source.length} caracteres, zero imports externos.`,
  )
  return `${JSON.stringify({ version: 1, sha256: createHash('sha256').update(source).digest('hex'), source }, null, 2)}\n`
}

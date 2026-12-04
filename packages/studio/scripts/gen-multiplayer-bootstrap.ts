import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { minify } from 'terser'
import { collectBundleLicenses } from '../../../scripts/lib/bundle-licenses'

if (Bun.version !== '1.3.11')
  throw new Error('Gere o bootstrap Multiplayer com Bun 1.3.11, como no CI.')
const entry = fileURLToPath(
  new URL('../src/official-extensions/multiplayer/preview/game2dBootstrap.ts', import.meta.url),
)
const output = new URL(
  '../src/official-extensions/multiplayer/preview/game2dBootstrap.generated.json',
  import.meta.url,
)
const root = fileURLToPath(new URL('../../../', import.meta.url))
process.chdir(root)
const built = await Bun.build({
  entrypoints: ['sz-multiplayer-game2d-bootstrap'],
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
        build.onResolve({ filter: /^sz-multiplayer-game2d-bootstrap$/ }, () => ({
          path: 'entry',
          namespace: 'multiplayer-bootstrap',
        }))
        build.onLoad({ filter: /.*/, namespace: 'multiplayer-bootstrap' }, () => ({
          loader: 'js',
          contents: `import {installGame2dMultiplayerBootstrap} from ${JSON.stringify(entry.replaceAll('\\', '/'))};__szInstallMultiplayer=installGame2dMultiplayerBootstrap;`,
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
    `O bootstrap precisa ser autossuficiente, sem caminhos locais e dentro do orçamento: ${JSON.stringify({ characters: source.length, imports: scan.imports, localPath: source.includes(entry) })}`,
  )
const content = `${JSON.stringify({ version: 1, sha256: createHash('sha256').update(source).digest('hex'), source }, null, 2)}\n`
if (process.argv.includes('--check')) {
  if ((await Bun.file(output).text()) !== content)
    throw new Error(
      'O bootstrap Multiplayer mudou. Rode bun run --cwd packages/studio gen:multiplayer-bootstrap.',
    )
} else await Bun.write(output, content)
console.log(`Bootstrap Multiplayer: ${source.length} caracteres, zero imports externos.`)

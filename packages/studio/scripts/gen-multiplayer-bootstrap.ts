import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, resolve as resolvePath } from 'node:path'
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
  { id: 'game3d', module: 'game3dBootstrap', install: 'installGame3dMultiplayerBootstrap' },
  {
    id: 'gamekit3d',
    module: 'gameKit3DBootstrap',
    install: 'installGameKit3DMultiplayerBootstrap',
  },
  { id: 'world3d', module: 'world3dBootstrap', install: 'installWorld3dMultiplayerBootstrap' },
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
          // O namespace do zod reexporta as traduções de todas as línguas (`z.locales`), um terço
          // do bootstrap. A partida só usa o padrão, o inglês, que o zod configura direto de
          // `locales/en.js`; nenhuma fonte empacotada lê `z.locales` (o gerador confere, abaixo).
          // O índice das línguas vira só o inglês.
          build.onResolve({ filter: /^\.\.\/locales\/index\.js$/ }, (args) => {
            if (!/[/\\]zod[/\\]v4[/\\](?:classic|core)[/\\]/.test(args.importer)) return undefined
            // O módulo trocado fica no caminho do ÍNDICE, nunca no do `en.js`: com o caminho do
            // `en.js`, o empacotador pode entregar este reexporte a quem importa o `en.js` direto
            // (o `schemas.js` do zod importa o padrão dele), e o padrão some (Etapa 3.4).
            return {
              path: resolvePath(dirname(args.importer), '../locales/index.js'),
              namespace: 'multiplayer-bootstrap-zod-locales',
            }
          })
          build.onLoad(
            { filter: /.*/, namespace: 'multiplayer-bootstrap-zod-locales' },
            (args) => ({
              loader: 'js',
              contents: `export { default as en } from ${JSON.stringify(resolvePath(dirname(args.path), 'en.js').replaceAll('\\', '/'))};`,
            }),
          )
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
  // O índice trocado das línguas do zod (acima) não é arquivo: as fontes reais dele já entram.
  const inputs = Object.keys(metadata.inputs).filter(
    (path) => !path.startsWith('multiplayer-bootstrap-zod-locales:'),
  )
  const forbidden = inputs.find((path) =>
    /(?:packages[/\\](?:members|payments|multiplayer-sim)[/\\]|studio[/\\]src[/\\](?:components|state|studio|blockly)[/\\]|node_modules[/\\](?:react|zustand|blockly|monaco-editor)[/\\])/.test(
      path,
    ),
  )
  if (forbidden)
    throw new Error(
      `O bootstrap infantil não pode carregar editor, servidor ou simulação: ${forbidden}`,
    )
  // O índice das línguas do zod ficou só com o inglês (acima): nenhuma fonte da plataforma
  // empacotada pode depender das outras traduções nem trocar a configuração do zod.
  const localeUser = inputs.find(
    (path) =>
      !/node_modules[/\\]/.test(path) &&
      /\.(?:[cm]?[jt]s|[jt]sx)$/.test(path) &&
      /\.locales\b|\bconfig\s*\(\s*z\.|\bz\.config\s*\(|zod\/(?:v4\/)?locales/.test(
        readFileSync(resolvePath(root, path), 'utf8'),
      ),
  )
  if (localeUser)
    throw new Error(`O bootstrap leva só a língua padrão do zod; ${localeUser} usa outra.`)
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
    // Initial measured baseline: about 444 kB with notices. Since the zod locale index carries only
    // English (Etapa 3.2), each engine measures about 268 kB. Individual engine budgets do not change.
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

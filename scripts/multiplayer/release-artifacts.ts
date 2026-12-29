/**
 * MP-53: gera e confere os dois artefatos do lançamento atual do Multiplayer, do MESMO lock.
 *
 * - `navegador`: o SDK do navegador (`scripts/multiplayer/sdk-navegador.ts`, empacotado pelo
 *   Bun 1.3.11) e os kernels que o lançamento serve (o atual e os retidos);
 * - `pacote-local`: a biblioteca do "Baixar fonte" do Python, montada pelo
 *   `packages/multiplayer-python/scripts/build.py`, com o kernel atual.
 *
 * Cada artefato leva `SHA256SUMS`, `DEPENDENCIAS.json` e `LICENCAS.txt`. O manifesto versionado
 * (`packages/multiplayer-sim/releases/<versão>.json`, `SdkReleaseManifest`) guarda o lock e o
 * SHA-256 de cada artefato; os artefatos em si não vão para o repositório (saem do CI). Antes de
 * gravar, os dois zips são varridos atrás de segredo, endereço interno e credencial.
 *
 * Uso:
 *   bun scripts/multiplayer/release-artifacts.ts --python <CPython 3.14.2> [--saida <pasta>]
 *       confere: monta os dois artefatos e reprova se o lock ou um SHA-256 não for o do manifesto;
 *   bun scripts/multiplayer/release-artifacts.ts --python <CPython 3.14.2> --gravar
 *       grava no manifesto atual o lock e os SHA-256 que acabou de montar.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import {
  parseSdkReleaseManifest,
  type SdkReleaseManifest,
  type SdkReleaseTarget,
  servedKernelHashes,
} from '../../packages/core/src/multiplayer/sdk-release'
import { verifyKernelArtifact } from '../../packages/multiplayer-sim/src/abi'
import {
  dependencyList,
  type JavaScriptDependency,
  KERNEL_DIRECTORY,
  licensesText,
  loadReleases,
  RELEASES_DIRECTORY,
  ROOT,
  readLock,
  sha256,
} from './sdk-release-deps'
import { readStoredZip, storedZip } from './zip-guardado'

const argv = process.argv.slice(2)
const option = (name: string) => {
  const index = argv.indexOf(name)
  return index >= 0 ? argv[index + 1] : undefined
}
const python = option('--python')
const write = argv.includes('--gravar')
const output = resolve(ROOT, option('--saida') ?? '.cache/multiplayer-sdk-release')
if (!python) throw new Error('Informe --python <CPython 3.14.2> (monta o pacote local).')

const PACOTE = join(ROOT, 'packages/multiplayer-python/pacote')
const LICENSE_FILE = /^(licen[cs]e|copying|notice|copyright|unlicense)([-._].*)?$/i

function run(command: string, args: string[]) {
  const result = spawnSync(command, args, { cwd: ROOT, encoding: 'utf8', timeout: 300_000 })
  if (result.status !== 0)
    throw new Error(
      `Falhou (${result.status}): ${command} ${args.join(' ')}\n${result.stdout}\n${result.stderr}`,
    )
  return result.stdout
}

function kernelFile(hash: string, current: string) {
  const name = `multiplayer_sim-${hash}.wasm`
  return hash === current ? join(KERNEL_DIRECTORY, name) : join(KERNEL_DIRECTORY, 'retidos', name)
}

/** Os kernels do lançamento, conferidos pelo hash e pelo contrato da ABI. */
async function readKernels(manifest: SdkReleaseManifest) {
  const kernels = new Map<string, Uint8Array>()
  for (const hash of servedKernelHashes(manifest)) {
    const path = kernelFile(hash, manifest.kernelHashes.current)
    if (!existsSync(path))
      throw new Error(`Falta o kernel ${hash.slice(0, 12)} em ${relative(ROOT, path)}.`)
    const bytes = new Uint8Array(readFileSync(path))
    if (sha256(bytes) !== hash)
      throw new Error(`O kernel ${relative(ROOT, path)} não bate com o hash do nome.`)
    await verifyKernelArtifact(bytes)
    kernels.set(hash, bytes)
  }
  const retainedDirectory = join(KERNEL_DIRECTORY, 'retidos')
  if (existsSync(retainedDirectory))
    for (const file of readdirSync(retainedDirectory)) {
      const hash = /^multiplayer_sim-([a-f0-9]{64})\.wasm$/.exec(file)?.[1]
      if (!hash || !manifest.kernelHashes.retained.includes(hash))
        throw new Error(
          `kernel/retidos/${file} não é um kernel retido do lançamento ${manifest.version}.`,
        )
    }
  return kernels
}

function packageRoot(path: string): string {
  let directory = dirname(path)
  while (directory !== dirname(directory)) {
    const manifest = join(directory, 'package.json')
    if (existsSync(manifest) && typeof JSON.parse(readFileSync(manifest, 'utf8')).name === 'string')
      return directory
    directory = dirname(directory)
  }
  throw new Error(`Sem package.json acima de ${path}.`)
}

/** O SDK do navegador empacotado e as dependências de terceiros que entraram nele. */
async function buildBrowserSdk() {
  const entry = join(ROOT, 'scripts/multiplayer/sdk-navegador.ts')
  const build = await Bun.build({
    entrypoints: [entry],
    target: 'browser',
    format: 'esm',
    minify: true,
    sourcemap: 'none',
    metafile: true,
  })
  if (!build.success || build.outputs.length !== 1)
    throw new Error(`O SDK do navegador não empacotou: ${build.logs.map(String).join('\n')}`)
  const code = new Uint8Array(await build.outputs[0]!.arrayBuffer())
  const inputs = Object.keys(build.metafile?.inputs ?? {})
  if (!inputs.length) throw new Error('O Bun não devolveu a lista de módulos do SDK (metafile).')
  const roots = new Map<string, string>()
  for (const input of inputs) {
    const absolute = resolve(ROOT, input)
    if (!absolute.includes('node_modules')) continue
    const directory = packageRoot(absolute)
    roots.set(directory, directory)
  }
  const texts: Record<string, string> = {}
  const dependencies: JavaScriptDependency[] = []
  for (const directory of roots.values()) {
    const manifest = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8')) as {
      name: string
      version: string
      license?: string
    }
    if (manifest.name.startsWith('@sistemazero/')) continue
    const files = readdirSync(directory)
      .filter((name) => LICENSE_FILE.test(name))
      .sort()
      .map((name) => {
        const text = readFileSync(join(directory, name), 'utf8').replace(/\r\n/g, '\n')
        const hash = sha256(text)
        texts[hash] = text
        return { name, sha256: hash }
      })
    if (!manifest.license) throw new Error(`${manifest.name} não declara licença.`)
    if (!files.length)
      throw new Error(`${manifest.name} ${manifest.version} não traz o texto da licença.`)
    dependencies.push({
      name: manifest.name,
      version: manifest.version,
      license: manifest.license,
      files,
    })
  }
  // Uma versão só de cada pacote, em ordem: a lista não depende de onde o pacote foi instalado.
  dependencies.sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version))
  const unique = dependencies.filter(
    (item, index) =>
      index === 0 ||
      item.name !== dependencies[index - 1]!.name ||
      item.version !== dependencies[index - 1]!.version,
  )
  return { code, dependencies: unique, texts }
}

function sums(files: Record<string, Uint8Array | string>) {
  const encoder = new TextEncoder()
  return Object.keys(files)
    .sort()
    .map((name) => {
      const content = files[name]!
      return `${sha256(typeof content === 'string' ? encoder.encode(content) : content)}  ${name}\n`
    })
    .join('')
}

const SECRET_PATTERNS: [string, RegExp][] = [
  ['chave privada', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['token de portador', /\bBearer\s+[A-Za-z0-9._~+/-]{20,}/],
  ['JWT', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\./],
  ['chave AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['token do GitHub', /\bgh[pousr]_[A-Za-z0-9]{30,}\b/],
  ['chave de pagamento', /\b(sk|rk)_(live|test)_[A-Za-z0-9]{10,}/],
  ['cabeçalho interno', /x-internal-token|x-auth-[a-z]|x-mp-upgrade/i],
  [
    'variável de segredo',
    /INTERNAL_API_TOKEN|MP_JOURNAL_KEYS|MP_NODE_REGISTRY_KEY|DATABASE_URL|R2_[A-Z_]+|[A-Z0-9]+_SECRET\b/,
  ],
  ['bilhete da sala', /upgradeTicket=|ticket=[A-Za-z0-9]/],
]

/** Varre um artefato: segredo nenhum; no pacote local, endereço nenhum fora das licenças. */
function scan(target: SdkReleaseTarget, zip: Uint8Array): string[] {
  const problems: string[] = []
  const decoder = new TextDecoder('utf-8', { fatal: true })
  for (const [name, data] of readStoredZip(zip)) {
    if (name.endsWith('.wasm')) continue
    let text: string
    try {
      text = decoder.decode(data)
    } catch {
      problems.push(`${name}: arquivo binário inesperado`)
      continue
    }
    for (const [label, pattern] of SECRET_PATTERNS)
      if (pattern.test(text)) problems.push(`${name}: ${label}`)
    if (target === 'pacote-local' && !name.endsWith('LICENCAS.txt')) {
      if (/:\/\//.test(text)) problems.push(`${name}: endereço`)
      if (/sistemazero\.com|railway|workers\.dev|cloudflare/i.test(text))
        problems.push(`${name}: endereço da plataforma`)
    }
    if (name.endsWith('LICENCAS.txt') && /sistemazero\.com|railway\.app|workers\.dev/i.test(text))
      problems.push(`${name}: endereço da plataforma`)
  }
  return problems
}

const releases = loadReleases()
const current = releases.at(-1)!
const manifest = current.manifest
const lock = readLock()

// 1. O lock: o kernel do lançamento é o qualificado; o SDK da sala é o instalado pelo bun.lock.
const requirements = readFileSync(join(PACOTE, 'requisitos-multiplayer.txt'), 'utf8')
if (!requirements.endsWith(lock.requirementsText))
  throw new Error(
    'O requisitos-multiplayer.txt não é o da qualificação de paridade (rode gerar.ts).',
  )
const lockFields: SdkReleaseManifest['lock'] = {
  compatibilityLockSha256: lock.compatibilitySha256,
  wasmHash: lock.compatibility.wasmHash,
  sdk: lock.compatibility.sdk,
  transport: lock.compatibility.transport,
  wasmtime: lock.wasmtime.version,
  requirementsSha256: sha256(requirements),
  cargoLockSha256: lock.cargoSha256,
}
const installedSdk = JSON.parse(
  readFileSync(
    join(
      packageRoot(Bun.resolveSync('@colyseus/sdk', join(ROOT, 'packages/multiplayer-client'))),
      'package.json',
    ),
    'utf8',
  ),
) as { version: string }
if (installedSdk.version !== lock.compatibility.sdk)
  throw new Error(
    `O @colyseus/sdk instalado (${installedSdk.version}) não é o do lock (${lock.compatibility.sdk}).`,
  )
if (manifest.kernelHashes.current !== lock.compatibility.wasmHash)
  throw new Error('O kernel atual do lançamento não é o do compatibility.lock.json.')

// 2. O pacote local em dia com o lançamento (versao.json, dependências e licenças).
run(process.execPath, ['packages/multiplayer-python/scripts/gerar.ts', '--check'])
const packageVersion = JSON.parse(
  readFileSync(join(PACOTE, 'sistemazero_multiplayer/versao.json'), 'utf8'),
) as { versao: string; kernel: string }
if (
  packageVersion.versao !== manifest.version ||
  packageVersion.kernel !== manifest.kernelHashes.current
)
  throw new Error('O versao.json do pacote local não é o do lançamento atual.')

const kernels = await readKernels(manifest)
rmSync(output, { recursive: true, force: true })
mkdirSync(output, { recursive: true })
const built = new Map<SdkReleaseTarget, Uint8Array>()

// 3. O SDK do navegador.
{
  const sdk = await buildBrowserSdk()
  const files: Record<string, Uint8Array | string> = {
    'LEIA-ME.txt': `SDK do navegador do Multiplayer do Sistema Zero, lançamento ${manifest.version}

- sdk/sistemazero-multiplayer.js: o cliente da sala online, a ponte com o jogo, a previsão local e a
  leitura do estado confirmado (o mesmo código que os apps do Sistema Zero usam).
- kernel/: o kernel da partida pelo SHA-256 no nome. O atual (${manifest.kernelHashes.current.slice(0, 12)}) e os
  retidos de lançamentos anteriores. Quem carrega confere o SHA-256 e recusa outro arquivo.
- SHA256SUMS: o SHA-256 de cada arquivo deste pacote.
- DEPENDENCIAS.json e LICENCAS.txt: o que é de terceiros e as licenças.

Este pacote não tem conta, senha, chave nem endereço de servidor.
`,
    'versao.json': `${JSON.stringify(
      {
        versao: manifest.version,
        protocolo: manifest.protocolVersion,
        protocolosAceitos: manifest.acceptedProtocolVersions.room,
        kernels: manifest.kernelHashes,
      },
      null,
      2,
    )}\n`,
    'sdk/sistemazero-multiplayer.js': sdk.code,
    'DEPENDENCIAS.json': `${JSON.stringify(dependencyList(manifest, lock, { javascript: sdk.dependencies }), null, 2)}\n`,
    'LICENCAS.txt': licensesText(manifest, lock, {
      javascript: sdk.dependencies,
      javascriptTexts: sdk.texts,
    }),
  }
  for (const [hash, bytes] of kernels) files[`kernel/multiplayer_sim-${hash}.wasm`] = bytes
  files.SHA256SUMS = sums(files)
  built.set('navegador', storedZip(files))
}

// 4. O pacote local, montado pelo Python.
{
  const destination = join(output, 'pacote-local.zip')
  const result = JSON.parse(
    run(python, [
      '-I',
      '-B',
      'packages/multiplayer-python/scripts/build.py',
      '--pacote',
      PACOTE,
      '--kernel',
      kernelFile(manifest.kernelHashes.current, manifest.kernelHashes.current),
      '--saida',
      destination,
    ]).trim(),
  ) as { sha256: string; versao: string }
  const zip = new Uint8Array(readFileSync(destination))
  rmSync(destination)
  if (result.versao !== manifest.version || result.sha256 !== sha256(zip))
    throw new Error('O build.py montou outro pacote.')
  const files = readStoredZip(zip)
  const listed = new TextDecoder().decode(files.get('SHA256SUMS'))
  const own = Object.fromEntries([...files].filter(([name]) => name !== 'SHA256SUMS'))
  if (listed !== sums(own)) throw new Error('O SHA256SUMS do pacote local não confere.')
  built.set('pacote-local', zip)
}

// 5. Segredo nenhum, e o resultado contra o manifesto.
const problems: string[] = []
for (const [target, zip] of built)
  for (const problem of scan(target, zip)) problems.push(`${target}: ${problem}`)
if (problems.length)
  throw new Error(`Os artefatos têm o que não pode sair:\n${problems.join('\n')}`)

const artifacts = manifest.artifacts.map((artifact) => {
  const zip = built.get(artifact.target)!
  return { ...artifact, sha256: sha256(zip), bytes: zip.length }
})
for (const artifact of artifacts) {
  const path = join(output, artifact.url)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, built.get(artifact.target)!)
}
const next = parseSdkReleaseManifest({ ...manifest, lock: lockFields, artifacts })
const nextText = `${JSON.stringify(next, null, 2)}\n`
writeFileSync(join(output, `${manifest.version}.json`), nextText)
writeFileSync(
  join(output, 'SHA256SUMS'),
  artifacts
    .map((artifact) => `${artifact.sha256}  ${artifact.url}\n`)
    .concat(`${sha256(nextText)}  ${manifest.version}.json\n`)
    .join(''),
)

const differences: string[] = []
for (const key of Object.keys(lockFields) as (keyof typeof lockFields)[])
  if (manifest.lock[key] !== lockFields[key]) differences.push(`lock.${key}`)
for (const artifact of artifacts) {
  const declared = manifest.artifacts.find((item) => item.target === artifact.target)!
  if (declared.sha256 !== artifact.sha256 || declared.bytes !== artifact.bytes)
    differences.push(
      `${artifact.target} (${artifact.sha256.slice(0, 12)}, ${artifact.bytes} bytes)`,
    )
}
const report = {
  lancamento: manifest.version,
  artefatos: artifacts.map(({ target, url, sha256: hash, bytes }) => ({
    target,
    url,
    sha256: hash,
    bytes,
  })),
  kernels: servedKernelHashes(manifest),
  saida: relative(ROOT, output).replace(/\\/g, '/'),
}
if (write) {
  writeFileSync(join(RELEASES_DIRECTORY, current.file), nextText)
  console.log(JSON.stringify({ ...report, gravado: current.file }, null, 2))
} else if (differences.length) {
  console.error(
    `O lançamento ${manifest.version} não confere com o que foi montado agora: ${differences.join(', ')}.\n` +
      'Se o lock mudou de propósito, corte um lançamento novo (releases/<versão>.json) e rode com --gravar.',
  )
  process.exit(1)
} else console.log(JSON.stringify({ ...report, conferido: true }, null, 2))

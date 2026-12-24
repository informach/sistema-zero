/**
 * MP-53: o lançamento atual do Multiplayer, as dependências e as licenças, tudo do MESMO lock.
 *
 * Usado pelo `packages/multiplayer-python/scripts/gerar.ts` (o `versao.json`, o
 * `DEPENDENCIAS.json` e o `LICENCAS.txt` que vão no pacote local) e pelo `release-artifacts.ts` (os
 * dois artefatos do lançamento). Nada aqui tem endereço da plataforma, conta ou segredo.
 */
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {
  compareSemver,
  parseSdkReleaseManifest,
  releaseSuccessionProblems,
  type SdkReleaseManifest,
} from '../../packages/core/src/multiplayer/sdk-release'
import {
  parseCargoLock,
  parseCompatibilityLock,
  parseWasmtimeRequirement,
} from './sdk-release-lock'

export const ROOT = resolve(import.meta.dir, '../..')
export const RELEASES_DIRECTORY = join(ROOT, 'packages/multiplayer-sim/releases')
export const KERNEL_DIRECTORY = join(ROOT, 'packages/multiplayer-sim/kernel')
export const COMPATIBILITY_LOCK = join(ROOT, 'packages/multiplayer/compatibility.lock.json')
export const CARGO_LOCK = join(ROOT, 'packages/multiplayer-sim/native/Cargo.lock')
export const PARITY_REQUIREMENTS = join(
  ROOT,
  'packages/multiplayer-sim/python/requirements-parity.txt',
)
export const LICENSES_DATA = join(
  ROOT,
  'packages/multiplayer-sim/native/licencas-das-dependencias.json',
)

export const sha256 = (bytes: Uint8Array | string) =>
  createHash('sha256').update(bytes).digest('hex')

export interface ReleaseFile {
  readonly file: string
  readonly sha256: string
  readonly manifest: SdkReleaseManifest
}

/** Todos os lançamentos versionados, do mais antigo ao atual, com a cadeia N/N-1 conferida. */
export function loadReleases(directory = RELEASES_DIRECTORY): ReleaseFile[] {
  const releases = readdirSync(directory)
    .filter((file) => /^\d+\.\d+\.\d+\.json$/.test(file))
    .map((file) => {
      const bytes = readFileSync(join(directory, file))
      const manifest = parseSdkReleaseManifest(JSON.parse(bytes.toString('utf8')))
      if (`${manifest.version}.json` !== file)
        throw new Error(`O manifesto ${file} declara a versão ${manifest.version}.`)
      return { file, sha256: sha256(bytes), manifest }
    })
    .sort((a, b) => compareSemver(a.manifest.version, b.manifest.version))
  if (!releases.length) throw new Error('Nenhum lançamento do Multiplayer em releases/.')
  if (releases[0]!.manifest.previous !== null)
    throw new Error(`O primeiro lançamento versionado (${releases[0]!.file}) aponta para outro.`)
  for (let index = 1; index < releases.length; index++) {
    const previous = releases[index - 1]!
    const next = releases[index]!
    const problems = releaseSuccessionProblems(previous.manifest, previous.sha256, next.manifest)
    if (problems.length)
      throw new Error(`${next.file} não sucede ${previous.file}: ${problems.join('; ')}.`)
  }
  return releases
}

export function currentRelease(directory = RELEASES_DIRECTORY): ReleaseFile {
  return loadReleases(directory).at(-1)!
}

export interface LicensesData {
  readonly formatVersion: 1
  readonly cargoLockSha256: string
  readonly crates: readonly {
    name: string
    version: string
    checksum: string
    license: string
    files: readonly { name: string; sha256: string }[]
  }[]
  readonly python: readonly { name: string; version: string; license: string }[]
  readonly texts: Readonly<Record<string, string>>
}

/** O lock lido e conferido: as licenças acompanham o Cargo.lock e o wasmtime pinado. */
export function readLock() {
  const compatibilityBytes = readFileSync(COMPATIBILITY_LOCK)
  const compatibility = parseCompatibilityLock(compatibilityBytes.toString('utf8'))
  const cargoBytes = readFileSync(CARGO_LOCK)
  const crates = parseCargoLock(cargoBytes.toString('utf8'))
  const requirementsText = readFileSync(PARITY_REQUIREMENTS, 'utf8').replace(/\r\n/g, '\n')
  const wasmtime = parseWasmtimeRequirement(requirementsText)
  const licenses = JSON.parse(readFileSync(LICENSES_DATA, 'utf8')) as LicensesData
  const stale = () =>
    new Error(
      'As licenças das dependências do kernel não acompanham o lock: rode bun scripts/multiplayer/licencas-do-kernel.ts.',
    )
  if (licenses.cargoLockSha256 !== sha256(cargoBytes)) throw stale()
  const registry = crates.filter((item) => item.checksum)
  if (
    registry.length !== licenses.crates.length ||
    registry.some((item, index) => {
      const entry = licenses.crates[index]!
      return (
        entry.name !== item.name ||
        entry.version !== item.version ||
        entry.checksum !== item.checksum
      )
    })
  )
    throw stale()
  for (const crate of licenses.crates)
    for (const file of crate.files) {
      const text = licenses.texts[file.sha256]
      if (text === undefined || sha256(text) !== file.sha256) throw stale()
    }
  const python = licenses.python.find((item) => item.name === 'wasmtime')
  if (!python || python.version !== wasmtime.version) throw stale()
  const own = crates.filter((item) => !item.checksum)
  return {
    compatibility,
    compatibilitySha256: sha256(compatibilityBytes),
    cargoSha256: sha256(cargoBytes),
    requirementsText,
    wasmtime: { ...wasmtime, license: python.license },
    crates: licenses.crates,
    ownCrates: own,
    texts: licenses.texts,
  }
}

export type ReleaseLock = ReturnType<typeof readLock>

/** O texto padrão da Apache-2.0 (o da crate `serde`), para as crates que não trazem o arquivo. */
function apacheText(lock: ReleaseLock): { sha256: string; text: string } {
  const serde = lock.crates.find((crate) => crate.name === 'serde')
  const file = serde?.files.find((item) => /apache/i.test(item.name))
  const text = file ? lock.texts[file.sha256] : undefined
  if (!file || !text?.includes('Apache License') || !text.includes('END OF TERMS AND CONDITIONS'))
    throw new Error('Falta o texto da Apache-2.0 entre as licenças do kernel.')
  return { sha256: file.sha256, text }
}

/** O `versao.json` do pacote local: a identidade do lançamento, sem artefatos nem endereços. */
export function localPackageVersion(manifest: SdkReleaseManifest) {
  return {
    versao: manifest.version,
    protocoloLocal: manifest.localProtocolVersion,
    protocolosLocaisAceitos: [...manifest.acceptedProtocolVersions.local].sort((a, b) => a - b),
    kernel: manifest.kernelHashes.current,
    python: {
      minimo: manifest.requirements.python.minimum,
      qualificados: manifest.requirements.python.qualified,
    },
    sistemas: manifest.requirements.systems.map((system) => ({
      sistema: system.os,
      arquitetura: system.arch,
      imagem: system.image,
      limites: system.limits,
    })),
  }
}

export interface JavaScriptDependency {
  readonly name: string
  readonly version: string
  readonly license: string
  readonly files: readonly { name: string; sha256: string }[]
}

/** A lista de dependências de um artefato (o kernel sempre; o resto conforme o alvo). */
export function dependencyList(
  manifest: SdkReleaseManifest,
  lock: ReleaseLock,
  extra: {
    readonly javascript?: readonly JavaScriptDependency[]
    readonly python?: boolean
  },
) {
  return {
    lancamento: manifest.version,
    kernel: {
      sha256: manifest.kernelHashes.current,
      retidos: manifest.kernelHashes.retained,
      crate: lock.ownCrates.map((item) => `${item.name} ${item.version}`),
      // Todas as crates do Cargo.lock (inclui as só de compilação): a lista nunca fica menor que o
      // que entrou no .wasm.
      crates: lock.crates.map(({ name, version, checksum, license }) => ({
        name,
        version,
        checksum,
        license,
      })),
    },
    ...(extra.javascript
      ? {
          javascript: extra.javascript.map(({ name, version, license }) => ({
            name,
            version,
            license,
          })),
        }
      : {}),
    ...(extra.python
      ? {
          python: [
            {
              name: 'wasmtime',
              version: lock.wasmtime.version,
              license: lock.wasmtime.license,
              instalacao: 'requisitos-multiplayer.txt (pip --require-hashes)',
              sha256: lock.wasmtime.hashes,
            },
          ],
        }
      : {}),
  }
}

/** O `LICENCAS.txt` de um artefato, com o texto de cada licença uma vez só. */
export function licensesText(
  manifest: SdkReleaseManifest,
  lock: ReleaseLock,
  extra: {
    readonly javascript?: readonly JavaScriptDependency[]
    readonly javascriptTexts?: Readonly<Record<string, string>>
    readonly python?: boolean
  },
): string {
  const apache = apacheText(lock)
  const used = new Map<string, string>()
  const lines: string[] = [
    `Licenças do Multiplayer do Sistema Zero, lançamento ${manifest.version}`,
    '',
    'Este arquivo lista o que é de terceiros dentro deste pacote e a licença de cada parte. Cada',
    'texto aparece uma vez no fim, com o SHA-256 dele entre colchetes.',
    '',
    `== Kernel da partida (multiplayer_sim-${manifest.kernelHashes.current}.wasm) ==`,
    '',
    `Compilado em Rust a partir da crate ${lock.ownCrates.map((item) => item.name).join(', ')}`,
    '(licença declarada no Cargo.toml: MIT) e das crates do Cargo.lock abaixo.',
    '',
  ]
  for (const crate of lock.crates) {
    const files = crate.files.length
      ? crate.files.map((file) => {
          used.set(file.sha256, lock.texts[file.sha256]!)
          return `${file.name} [${file.sha256.slice(0, 16)}]`
        })
      : (() => {
          used.set(apache.sha256, apache.text)
          return [
            `sem arquivo de licença na crate; vale o texto da Apache-2.0 [${apache.sha256.slice(0, 16)}]`,
          ]
        })()
    lines.push(`- ${crate.name} ${crate.version} (${crate.license}): ${files.join(', ')}`)
  }
  if (extra.javascript?.length) {
    lines.push('', '== SDK do navegador (JavaScript) ==', '')
    for (const dependency of extra.javascript) {
      for (const file of dependency.files)
        used.set(file.sha256, extra.javascriptTexts?.[file.sha256] ?? '')
      lines.push(
        `- ${dependency.name} ${dependency.version} (${dependency.license}): ${dependency.files
          .map((file) => `${file.name} [${file.sha256.slice(0, 16)}]`)
          .join(', ')}`,
      )
    }
  }
  if (extra.python) {
    lines.push(
      '',
      '== Instalado pelo requisitos-multiplayer.txt (não vai dentro deste pacote) ==',
      '',
      `- wasmtime ${lock.wasmtime.version} (${lock.wasmtime.license}), pelo pip com os hashes das wheels.`,
    )
  }
  lines.push('', '== Textos ==')
  for (const [hash, text] of [...used].sort(([a], [b]) => a.localeCompare(b))) {
    if (sha256(text) !== hash) throw new Error(`Texto de licença ${hash.slice(0, 12)} não confere.`)
    lines.push('', `[${hash.slice(0, 16)}]`, '', text.trimEnd())
  }
  return `${lines.join('\n')}\n`
}

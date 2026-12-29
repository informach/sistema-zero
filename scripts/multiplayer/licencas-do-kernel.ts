/**
 * MP-53: as licenças do que vai dentro do kernel do Multiplayer e do que o pacote local instala.
 *
 * O kernel `.wasm` é compilado das crates do `Cargo.lock` (`packages/multiplayer-sim/native`) e vai
 * no SDK do navegador e no "Baixar fonte" do Python. Este script baixa cada crate do lock no
 * registro oficial, CONFERE o SHA-256 contra o `checksum` do lock, lê o `license` do Cargo.toml da
 * crate e guarda os textos de licença que ela traz (LICENSE*, COPYING*, NOTICE*, COPYRIGHT*). Do
 * wasmtime do pip (instalado pelo `requisitos-multiplayer.txt`, não vai no zip) guarda a licença
 * declarada no índice oficial.
 *
 * Saída: `packages/multiplayer-sim/native/licencas-das-dependencias.json` (versionado). O
 * `release-artifacts.ts` reprova quando o lock muda e este arquivo não acompanha. Rode de novo
 * quando o `Cargo.lock` ou o wasmtime mudarem:
 *
 *   bun scripts/multiplayer/licencas-do-kernel.ts
 */
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseCargoLock, parseWasmtimeRequirement } from './sdk-release-lock'

const root = resolve(import.meta.dir, '../..')
const lockPath = resolve(root, 'packages/multiplayer-sim/native/Cargo.lock')
const requirementsPath = resolve(root, 'packages/multiplayer-sim/python/requirements-parity.txt')
const outputPath = resolve(root, 'packages/multiplayer-sim/native/licencas-das-dependencias.json')
const headers = { 'user-agent': 'sistemazero-licencas/1.0' }
const LICENSE_FILE = /^(licen[cs]e|copying|notice|copyright|unlicense)([-._].*)?$/i

const sha256 = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex')

function readTar(bytes: Uint8Array): Map<string, Uint8Array> {
  const files = new Map<string, Uint8Array>()
  const decoder = new TextDecoder()
  let offset = 0
  let longName: string | null = null
  while (offset + 512 <= bytes.length) {
    const header = bytes.subarray(offset, offset + 512)
    if (header.every((byte) => byte === 0)) break
    const field = (start: number, length: number) =>
      decoder.decode(header.subarray(start, start + length)).replace(/\0.*$/s, '')
    const size = Number.parseInt(field(124, 12).trim() || '0', 8)
    const type = field(156, 1)
    const prefix = field(345, 155)
    let name = longName ?? (prefix ? `${prefix}/${field(0, 100)}` : field(0, 100))
    longName = null
    const body = bytes.subarray(offset + 512, offset + 512 + size)
    if (type === 'L') longName = decoder.decode(body).replace(/\0.*$/s, '')
    else if (type === '0' || type === '') {
      name = name.replace(/^\.\//, '')
      files.set(name, body)
    }
    offset += 512 + Math.ceil(size / 512) * 512
  }
  return files
}

/** O `license` (SPDX) do `[package]` de um Cargo.toml. */
function cargoLicense(toml: string): { license: string | null; licenseFile: string | null } {
  const start = toml.search(/^\[package\]\s*$/m)
  if (start < 0) return { license: null, licenseFile: null }
  const rest = toml.slice(start + '[package]'.length)
  const end = rest.search(/^\[/m)
  const section = end < 0 ? rest : rest.slice(0, end)
  const pick = (key: string) =>
    new RegExp(`^${key}\\s*=\\s*"([^"]+)"`, 'm').exec(section)?.[1] ?? null
  return { license: pick('license'), licenseFile: pick('license-file') }
}

const crates = parseCargoLock(readFileSync(lockPath, 'utf8')).filter((item) => item.checksum)
const texts: Record<string, string> = {}
const entries = []
for (const crate of crates) {
  const url = `https://static.crates.io/crates/${crate.name}/${crate.name}-${crate.version}.crate`
  const response = await fetch(url, { headers })
  if (!response.ok) throw new Error(`${crate.name} ${crate.version}: HTTP ${response.status}`)
  const archive = new Uint8Array(await response.arrayBuffer())
  if (sha256(archive) !== crate.checksum)
    throw new Error(`${crate.name} ${crate.version}: o arquivo baixado não bate com o Cargo.lock.`)
  const files = readTar(Bun.gunzipSync(archive))
  const base = `${crate.name}-${crate.version}/`
  const toml = files.get(`${base}Cargo.toml`)
  if (!toml) throw new Error(`${crate.name} ${crate.version}: sem Cargo.toml.`)
  const { license, licenseFile } = cargoLicense(new TextDecoder().decode(toml))
  const found: { name: string; sha256: string }[] = []
  for (const [path, body] of [...files].sort(([a], [b]) => a.localeCompare(b))) {
    if (!path.startsWith(base)) continue
    const name = path.slice(base.length)
    if (name.includes('/') && name !== licenseFile) continue
    if (!LICENSE_FILE.test(name) && name !== licenseFile) continue
    const text = new TextDecoder().decode(body).replace(/\r\n/g, '\n')
    const key = sha256(text)
    texts[key] = text
    found.push({ name, sha256: key })
  }
  if (!license && !licenseFile)
    throw new Error(`${crate.name} ${crate.version}: sem licença declarada.`)
  entries.push({
    name: crate.name,
    version: crate.version,
    checksum: crate.checksum,
    license: license ?? `arquivo ${licenseFile}`,
    files: found,
  })
  console.log(
    `${crate.name} ${crate.version}: ${license ?? licenseFile} (${found.length} texto(s))`,
  )
}

const wasmtime = parseWasmtimeRequirement(readFileSync(requirementsPath, 'utf8'))
const pypi = (await (
  await fetch(`https://pypi.org/pypi/wasmtime/${wasmtime.version}/json`, { headers })
).json()) as {
  info: { license_expression?: string | null; license?: string | null; version: string }
  urls: { digests: { sha256: string } }[]
}
if (pypi.info.version !== wasmtime.version)
  throw new Error('O índice devolveu outra versão do wasmtime.')
const published = new Set(pypi.urls.map((item) => item.digests.sha256))
for (const hash of wasmtime.hashes)
  if (!published.has(hash))
    throw new Error(`O hash ${hash} não é de uma wheel publicada do wasmtime.`)
const pythonLicense = pypi.info.license_expression || pypi.info.license
if (!pythonLicense) throw new Error('O wasmtime não declara licença no índice.')

const sortedTexts = Object.fromEntries(Object.entries(texts).sort(([a], [b]) => a.localeCompare(b)))
writeFileSync(
  outputPath,
  `${JSON.stringify(
    {
      formatVersion: 1,
      cargoLockSha256: sha256(readFileSync(lockPath)),
      crates: entries,
      python: [{ name: 'wasmtime', version: wasmtime.version, license: pythonLicense }],
      texts: sortedTexts,
    },
    null,
    2,
  )}\n`,
)
console.log(`${entries.length} crates, ${Object.keys(sortedTexts).length} textos de licença.`)

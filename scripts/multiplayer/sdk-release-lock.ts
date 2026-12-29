/**
 * MP-53: leitura do lock de onde saem os dois artefatos do lançamento do Multiplayer.
 *
 * O "lock" é o conjunto versionado que fixa o que vai no SDK do navegador e no pacote local:
 * - `packages/multiplayer/compatibility.lock.json`: o kernel qualificado (`wasmHash`), o SDK da
 *   sala (`sdk`) e o transporte;
 * - `packages/multiplayer-sim/native/Cargo.lock`: as crates compiladas no kernel;
 * - `packages/multiplayer-sim/python/requirements-parity.txt`: o wasmtime do pip, com os hashes das
 *   wheels (é o `requisitos-multiplayer.txt` do pacote local);
 * - o `bun.lock` da raiz: as versões exatas dos pacotes JavaScript do SDK do navegador.
 */

export interface CargoLockPackage {
  readonly name: string
  readonly version: string
  readonly source: string | null
  readonly checksum: string | null
}

export function parseCargoLock(text: string): CargoLockPackage[] {
  const packages: CargoLockPackage[] = []
  for (const block of text
    .replace(/\r\n/g, '\n')
    .split(/^\[\[package\]\]\n/m)
    .slice(1)) {
    const field = (key: string) => new RegExp(`^${key} = "([^"]*)"$`, 'm').exec(block)?.[1] ?? null
    const name = field('name')
    const version = field('version')
    if (!name || !version) throw new Error('Cargo.lock fora do formato esperado.')
    packages.push({ name, version, source: field('source'), checksum: field('checksum') })
  }
  return packages
}

export function parseWasmtimeRequirement(text: string): {
  version: string
  hashes: string[]
} {
  const normalized = text.replace(/\r\n/g, '\n')
  const version = /^wasmtime==(\d+\.\d+\.\d+)\s*\\?$/m.exec(normalized)?.[1]
  if (!version) throw new Error('O requisito do wasmtime não está fixado numa versão exata.')
  const hashes = [...normalized.matchAll(/--hash=sha256:([a-f0-9]{64})/g)].map((match) => match[1]!)
  if (!hashes.length) throw new Error('O requisito do wasmtime não traz os hashes das wheels.')
  return { version, hashes }
}

export interface CompatibilityLock {
  readonly wasmHash: string
  readonly sdk: string
  readonly transport: string
  readonly dependencies: readonly { name: string; version: string; license: string }[]
}

export function parseCompatibilityLock(text: string): CompatibilityLock {
  const lock = JSON.parse(text) as Partial<CompatibilityLock> & { success?: boolean }
  if (
    lock.success !== true ||
    typeof lock.wasmHash !== 'string' ||
    !/^[a-f0-9]{64}$/.test(lock.wasmHash) ||
    typeof lock.sdk !== 'string' ||
    typeof lock.transport !== 'string' ||
    !Array.isArray(lock.dependencies)
  )
    throw new Error('O compatibility.lock.json não é de uma qualificação aprovada.')
  return lock as CompatibilityLock
}

/**
 * MP-53: o manifesto versionado do lançamento e os kernels que o app serve (N e N-1).
 *
 * A "atualização" é um lançamento candidato N+1 montado pela política (`releaseSuccessionProblems`):
 * outro kernel atual e o kernel de N retido. A página aberta antes da atualização é o código de N,
 * que pede o kernel dele pelo hash no caminho público e confere os bytes e a ABI.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  parseSdkReleaseManifest,
  releaseSuccessionProblems,
  type SdkReleaseManifest,
} from '@sistemazero/core/multiplayer/sdk-release'
import { readCurrentRelease, syncKernels } from '../scripts/sync-kernel.mjs'
import { verifyKernelArtifact } from '../src/abi'
import { COMMITTED_KERNEL_FILE, COMMITTED_KERNEL_HASH } from '../src/committedKernel'

const root = resolve(import.meta.dir, '..')
const sha256 = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex')
const lock = JSON.parse(
  readFileSync(resolve(root, '../multiplayer/compatibility.lock.json'), 'utf8'),
) as { wasmHash: string }
const kernelN = new Uint8Array(readFileSync(resolve(root, 'kernel', COMMITTED_KERNEL_FILE)))
const temporaries: string[] = []

afterEach(() => {
  for (const directory of temporaries.splice(0)) rmSync(directory, { recursive: true, force: true })
})

function temporary() {
  const directory = mkdtempSync(join(tmpdir(), 'sz-mp53-'))
  temporaries.push(directory)
  return directory
}

function releaseFile(version: string) {
  const bytes = readFileSync(resolve(root, 'releases', `${version}.json`))
  return {
    manifest: parseSdkReleaseManifest(JSON.parse(bytes.toString('utf8'))),
    sha: sha256(bytes),
  }
}

/** O lançamento seguinte pela política: kernel novo atual, o de `previous` retido. */
function successor(
  previous: SdkReleaseManifest,
  previousSha: string,
  kernelHash: string,
  version: string,
) {
  return parseSdkReleaseManifest({
    ...previous,
    version,
    previous: {
      version: previous.version,
      protocolVersion: previous.protocolVersion,
      localProtocolVersion: previous.localProtocolVersion,
      kernelHash: previous.kernelHashes.current,
      manifestSha256: previousSha,
    },
    kernelHashes: { current: kernelHash, retained: [previous.kernelHashes.current] },
    lock: { ...previous.lock, wasmHash: kernelHash },
  })
}

/** A página de uma versão pede o kernel dela pelo hash no caminho público e confere tudo. */
async function pageLoadsKernel(publicDirectory: string, expected: string) {
  let bytes: Uint8Array
  try {
    bytes = new Uint8Array(readFileSync(join(publicDirectory, `multiplayer_sim-${expected}.wasm`)))
  } catch {
    return 'ausente'
  }
  if (sha256(bytes) !== expected) return 'alterado'
  await verifyKernelArtifact(bytes)
  return 'ok'
}

describe('lançamento do SDK do Multiplayer (MP-53)', () => {
  test('o lançamento atual é o do kernel versionado e do compatibility.lock.json', async () => {
    const current = await readCurrentRelease(resolve(root, 'releases'))
    const manifest = parseSdkReleaseManifest(current)
    expect(manifest.kernelHashes.current).toBe(COMMITTED_KERNEL_HASH)
    expect(manifest.lock.wasmHash).toBe(lock.wasmHash)
    expect(manifest.lock.compatibilityLockSha256).toBe(
      sha256(readFileSync(resolve(root, '../multiplayer/compatibility.lock.json'))),
    )
    expect(manifest.lock.cargoLockSha256).toBe(
      sha256(readFileSync(resolve(root, 'native/Cargo.lock'))),
    )
    // Cada kernel retido está em kernel/retidos e é exatamente o do hash.
    for (const hash of manifest.kernelHashes.retained)
      expect(
        sha256(readFileSync(resolve(root, 'kernel/retidos', `multiplayer_sim-${hash}.wasm`))),
      ).toBe(hash)
  })

  test('o build do app copia só os kernels do lançamento atual', async () => {
    const current = await readCurrentRelease(resolve(root, 'releases'))
    const target = join(temporary(), 'public/multiplayer')
    mkdirSync(target, { recursive: true })
    writeFileSync(join(target, `multiplayer_sim-${'f'.repeat(64)}.wasm`), 'kernel antigo')
    const copied = await syncKernels({
      release: current,
      lockWasmHash: lock.wasmHash,
      kernelDirectory: resolve(root, 'kernel'),
      target,
    })
    expect(copied[0]).toBe(COMMITTED_KERNEL_HASH)
    expect(readdirSync(target).sort()).toEqual(
      copied.map((hash: string) => `multiplayer_sim-${hash}.wasm`).sort(),
    )
    expect(await pageLoadsKernel(target, COMMITTED_KERNEL_HASH)).toBe('ok')
  })

  test('N/N-1: a página aberta antes da atualização continua carregando o kernel dela', async () => {
    const n = releaseFile(readCurrentReleaseVersion())
    // O kernel de N+1 (bytes de exemplo: o build do app só confere o hash do nome).
    const kernelNext = new TextEncoder().encode('kernel do lançamento seguinte')
    const hashNext = sha256(kernelNext)
    const next = successor(n.manifest, n.sha, hashNext, '99.0.0')
    expect(releaseSuccessionProblems(n.manifest, n.sha, next)).toEqual([])

    const kernels = join(temporary(), 'kernel')
    mkdirSync(join(kernels, 'retidos'), { recursive: true })
    writeFileSync(join(kernels, `multiplayer_sim-${hashNext}.wasm`), kernelNext)
    writeFileSync(join(kernels, 'retidos', COMMITTED_KERNEL_FILE), kernelN)
    const target = join(temporary(), 'public/multiplayer')
    const served = await syncKernels({
      release: next,
      lockWasmHash: hashNext,
      kernelDirectory: kernels,
      target,
    })
    expect(served).toEqual([hashNext, COMMITTED_KERNEL_HASH])
    // A página de N (aberta antes) e a de N+1 (aberta depois) carregam cada uma o seu kernel.
    expect(await pageLoadsKernel(target, COMMITTED_KERNEL_HASH)).toBe('ok')
    expect(readFileSync(join(target, `multiplayer_sim-${hashNext}.wasm`))).toEqual(
      Buffer.from(kernelNext),
    )

    // Sem reter o kernel de N, a política recusa o lançamento (a página de N perderia o kernel).
    const dropped = parseSdkReleaseManifest({
      ...next,
      kernelHashes: { current: hashNext, retained: [] },
    })
    expect(releaseSuccessionProblems(n.manifest, n.sha, dropped).join()).toContain(
      'não é atual nem retido',
    )

    // N+2 retém só o de N+1: o kernel de N sai do app (a política é N/N-1).
    const nextText = `${JSON.stringify(next, null, 2)}\n`
    const kernelAfter = new TextEncoder().encode('kernel de N+2')
    const after = successor(next, sha256(nextText), sha256(kernelAfter), '99.1.0')
    rmSync(join(kernels, 'retidos', COMMITTED_KERNEL_FILE))
    rmSync(join(kernels, `multiplayer_sim-${hashNext}.wasm`))
    writeFileSync(join(kernels, 'retidos', `multiplayer_sim-${hashNext}.wasm`), kernelNext)
    writeFileSync(join(kernels, `multiplayer_sim-${sha256(kernelAfter)}.wasm`), kernelAfter)
    await syncKernels({
      release: after,
      lockWasmHash: sha256(kernelAfter),
      kernelDirectory: kernels,
      target,
    })
    expect(await pageLoadsKernel(target, COMMITTED_KERNEL_HASH)).toBe('ausente')
    expect(readdirSync(target).sort()).toEqual(
      [`multiplayer_sim-${sha256(kernelAfter)}.wasm`, `multiplayer_sim-${hashNext}.wasm`].sort(),
    )
  })

  test('kernel retido alterado ou ausente para o build com a frase', async () => {
    const n = releaseFile(readCurrentReleaseVersion())
    const kernelNext = new TextEncoder().encode('outro kernel')
    const next = successor(n.manifest, n.sha, sha256(kernelNext), '99.0.0')
    const kernels = join(temporary(), 'kernel')
    mkdirSync(join(kernels, 'retidos'), { recursive: true })
    writeFileSync(join(kernels, `multiplayer_sim-${sha256(kernelNext)}.wasm`), kernelNext)
    const target = join(temporary(), 'public/multiplayer')
    const options = {
      release: next,
      lockWasmHash: sha256(kernelNext),
      kernelDirectory: kernels,
      target,
    }
    await expect(syncKernels(options)).rejects.toThrow('Falta o kernel')
    const tampered = kernelN.slice()
    tampered[10] = (tampered[10] ?? 0) ^ 1
    writeFileSync(join(kernels, 'retidos', COMMITTED_KERNEL_FILE), tampered)
    await expect(syncKernels(options)).rejects.toThrow('foi alterado')
    await expect(syncKernels({ ...options, lockWasmHash: COMMITTED_KERNEL_HASH })).rejects.toThrow(
      'não é o qualificado',
    )
  })
})

function readCurrentReleaseVersion() {
  const versions = readdirSync(resolve(root, 'releases'))
    .filter((file) => /^\d+\.\d+\.\d+\.json$/.test(file))
    .map((file) => file.replace(/\.json$/, ''))
  return versions
    .sort((a, b) => {
      const x = a.split('.').map(Number)
      const y = b.split('.').map(Number)
      return x[0]! - y[0]! || x[1]! - y[1]! || x[2]! - y[2]!
    })
    .at(-1)!
}

describe('MP-58: o protocolo do lançamento é o do código', () => {
  test('a sala online e a rede de casa falam a versão do lançamento e aceitam a anterior', () => {
    const { manifest } = releaseFile('1.0.0')
    const room = readFileSync(resolve(root, '../multiplayer-client/src/room-protocol.ts'), 'utf8')
    const local = readFileSync(
      resolve(root, '../multiplayer-python/pacote/sistemazero_multiplayer/protocolo.py'),
      'utf8',
    )
    expect(Number(/export const ROOM_PROTOCOL_VERSION = (\d+)/.exec(room)?.[1])).toBe(
      manifest.protocolVersion,
    )
    const accepted = /ROOM_ACCEPTED_PROTOCOL_VERSIONS[^=]*= Object\.freeze\(\[([^\]]*)\]\)/.exec(
      room,
    )?.[1]
    expect(accepted?.split(',').map((item) => Number(item.trim()))).toEqual(
      manifest.acceptedProtocolVersions.room,
    )
    expect(Number(/^VERSAO = (\d+)$/m.exec(local)?.[1])).toBe(manifest.localProtocolVersion)
    // O protocolo 1 (o das páginas e dos downloads de antes dos deltas) continua aceito.
    expect(manifest.acceptedProtocolVersions.room).toContain(1)
    expect(manifest.acceptedProtocolVersions.local).toContain(1)
  })
})

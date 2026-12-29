import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { kernelSourceHash } from '../../packages/multiplayer-sim/scripts/build'
import { verifyKernelArtifact } from '../../packages/multiplayer-sim/src/abi'

const root = resolve(import.meta.dir, '../..')
const rebuild = 'bun run --cwd packages/multiplayer-sim verify:reproducibility'

/** Test artifacts must match current sources as well as the pinned WASM and ABI. */
export async function verifyQualifiedKernel(
  bytes: Uint8Array,
  report: unknown,
  expected: { sourceHash: string; wasmHash: string },
) {
  if (
    !report ||
    typeof report !== 'object' ||
    !('rust' in report) ||
    typeof report.rust !== 'string' ||
    !report.rust.startsWith('rustc 1.100.1 ') ||
    !('reproducible' in report) ||
    report.reproducible !== true ||
    !('sourceHash' in report) ||
    report.sourceHash !== expected.sourceHash
  )
    throw new Error(`Reconstrua e verifique o kernel das fontes atuais: ${rebuild}.`)
  const hash = createHash('sha256').update(bytes).digest('hex')
  if (!('sha256' in report) || report.sha256 !== hash || expected.wasmHash !== hash)
    throw new Error('O kernel não corresponde ao build reproduzível e ao compatibility.lock.json.')
  await verifyKernelArtifact(bytes)
  return { bytes, hash, sourceHash: expected.sourceHash }
}

export async function readQualifiedKernel() {
  let bytes: Uint8Array
  let report: unknown
  try {
    bytes = new Uint8Array(
      await readFile(resolve(root, '.cache/multiplayer-sim/multiplayer_sim.wasm')),
    )
    report = JSON.parse(
      await readFile(resolve(root, '.cache/multiplayer-sim/build-report.json'), 'utf8'),
    )
  } catch {
    throw new Error(`Kernel do Multiplayer ausente ou inválido. Construa com ${rebuild}.`)
  }
  const lock: unknown = JSON.parse(
    await readFile(resolve(root, 'packages/multiplayer/compatibility.lock.json'), 'utf8'),
  )
  if (
    !lock ||
    typeof lock !== 'object' ||
    !('wasmHash' in lock) ||
    typeof lock.wasmHash !== 'string'
  )
    throw new Error('O compatibility.lock.json não declara um kernel qualificado.')
  return verifyQualifiedKernel(bytes, report, {
    sourceHash: await kernelSourceHash(),
    wasmHash: lock.wasmHash,
  })
}

if (import.meta.main) {
  const artifact = await readQualifiedKernel()
  console.log(
    JSON.stringify({
      hash: artifact.hash,
      sourceHash: artifact.sourceHash,
      bytes: artifact.bytes.length,
    }),
  )
}

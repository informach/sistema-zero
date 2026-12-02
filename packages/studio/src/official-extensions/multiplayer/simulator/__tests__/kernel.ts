import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { verifyKernelArtifact } from '@sistemazero/multiplayer-sim/abi'
import { kernelSourceHash } from '../../../../../../multiplayer-sim/scripts/build'

/**
 * O kernel WASM real dos testes do simulador, conferido pelo mesmo caminho da qualificação
 * oficial (`packages/multiplayer/src/qualification/runtime.ts`): build reproduzível com
 * `rustc 1.100.1`, `sourceHash` igual ao das fontes atuais, sha256 do arquivo igual ao do
 * relatório e ao `wasmHash` de `compatibility.lock.json`, e `verifyKernelArtifact`.
 *
 * Sem o artefato, o teste FALHA com a instrução (não pula): numa worktree nova, construa com
 * `bun run --cwd packages/multiplayer-sim verify:reproducibility`.
 */

const root = resolve(import.meta.dir, '../../../../../../..')
const cache = resolve(root, '.cache/multiplayer-sim')

export interface QualifiedKernel {
  bytes: Uint8Array
  hash: string
}

let loaded: Promise<QualifiedKernel> | undefined

async function qualify(): Promise<QualifiedKernel> {
  let bytes: Uint8Array
  let report: Record<string, unknown>
  try {
    bytes = new Uint8Array(await readFile(resolve(cache, 'multiplayer_sim.wasm')))
    report = JSON.parse(await readFile(resolve(cache, 'build-report.json'), 'utf8'))
  } catch {
    throw new Error(
      `Kernel do Multiplayer ausente em ${cache}. Construa com ` +
        '`bun run --cwd packages/multiplayer-sim verify:reproducibility`.',
    )
  }
  if (
    typeof report.rust !== 'string' ||
    !report.rust.startsWith('rustc 1.100.1 ') ||
    report.reproducible !== true ||
    report.sourceHash !== (await kernelSourceHash())
  )
    throw new Error('Reconstrua e verifique o kernel a partir das fontes atuais.')
  const hash = createHash('sha256').update(bytes).digest('hex')
  if (report.sha256 !== hash) throw new Error('Hash do kernel divergente do build reproduzível.')
  const lock = JSON.parse(
    await readFile(resolve(root, 'packages/multiplayer/compatibility.lock.json'), 'utf8'),
  ) as { wasmHash?: string }
  if (lock.wasmHash !== hash)
    throw new Error('O kernel não é o qualificado em compatibility.lock.json.')
  await verifyKernelArtifact(bytes)
  return { bytes, hash }
}

export function qualifiedKernel(): Promise<QualifiedKernel> {
  loaded ??= qualify()
  return loaded
}

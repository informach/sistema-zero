import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { verifyKernelArtifact } from '../src/abi'
import {
  COMMITTED_KERNEL_FILE,
  COMMITTED_KERNEL_HASH,
  COMMITTED_KERNEL_PUBLIC_PATH,
} from '../src/committedKernel'

const root = resolve(import.meta.dir, '..')

test('o kernel versionado é o qualificado no lock, com o hash no nome e o contrato da ABI', async () => {
  const lock = JSON.parse(
    await readFile(resolve(root, '../multiplayer/compatibility.lock.json'), 'utf8'),
  ) as { wasmHash: string }
  expect(COMMITTED_KERNEL_HASH).toBe(lock.wasmHash)
  expect(COMMITTED_KERNEL_FILE).toBe(`multiplayer_sim-${lock.wasmHash}.wasm`)
  expect(COMMITTED_KERNEL_PUBLIC_PATH).toBe(`/multiplayer/${COMMITTED_KERNEL_FILE}`)
  const bytes = new Uint8Array(await readFile(resolve(root, 'kernel', COMMITTED_KERNEL_FILE)))
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(COMMITTED_KERNEL_HASH)
  await verifyKernelArtifact(bytes)
})

test('só um kernel fica versionado: o anterior sai quando o novo entra', async () => {
  const files = (await readdir(resolve(root, 'kernel'))).filter((name) => name.endsWith('.wasm'))
  expect(files).toEqual([COMMITTED_KERNEL_FILE])
})

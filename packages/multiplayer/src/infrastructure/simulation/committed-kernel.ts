import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import {
  COMMITTED_KERNEL_FILE,
  COMMITTED_KERNEL_HASH,
} from '@sistemazero/multiplayer-sim/committed-kernel'

/**
 * O kernel que a sala online executa: o mesmo arquivo qualificado e versionado que o simulador do
 * editor usa (`packages/multiplayer-sim/kernel/`). O CI confere que ele é idêntico ao build
 * reproduzível; aqui o boot confere o hash antes de aceitar qualquer sala.
 */
export const COMMITTED_KERNEL_PATH = resolve(
  import.meta.dir,
  '../../../../multiplayer-sim/kernel',
  COMMITTED_KERNEL_FILE,
)

export async function loadCommittedKernel(): Promise<{ path: string; hash: string }> {
  const bytes = new Uint8Array(await Bun.file(COMMITTED_KERNEL_PATH).arrayBuffer())
  const hash = createHash('sha256').update(bytes).digest('hex')
  if (hash !== COMMITTED_KERNEL_HASH)
    throw new Error('O kernel versionado não confere com o hash qualificado.')
  return { path: COMMITTED_KERNEL_PATH, hash }
}

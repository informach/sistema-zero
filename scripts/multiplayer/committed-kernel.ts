import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { COMMITTED_KERNEL_FILE } from '../../packages/multiplayer-sim/src/committedKernel'

/**
 * O kernel versionado (servido aos apps) precisa ser idêntico, byte a byte, ao build reproduzível
 * desta revisão. Roda no job do kernel depois de `qualified-kernel.ts`.
 */
const root = resolve(import.meta.dir, '../..')
const built = new Uint8Array(
  await readFile(resolve(root, '.cache/multiplayer-sim/multiplayer_sim.wasm')),
)
const committed = new Uint8Array(
  await readFile(resolve(root, 'packages/multiplayer-sim/kernel', COMMITTED_KERNEL_FILE)),
)
if (built.length !== committed.length || built.some((value, index) => value !== committed[index]))
  throw new Error(
    'O kernel versionado difere do build reproduzível: gere, qualifique e atualize kernel/, o lock e committedKernel.ts.',
  )
console.log(`Kernel versionado idêntico ao build reproduzível (${COMMITTED_KERNEL_FILE}).`)

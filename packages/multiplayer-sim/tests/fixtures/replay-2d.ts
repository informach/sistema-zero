import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { SimulationConfig } from '../../src/session'
import rules from './2d-race.json'

export { replay2dFrame, replay2dInputs } from './replay-2d-frames'

export async function load2dFixture(
  artifact = process.env.MULTIPLAYER_TEST_ARTIFACT ?? 'multiplayer_sim.wasm',
): Promise<SimulationConfig> {
  if (!/^[a-z0-9_-]+\.wasm$/.test(artifact)) throw new Error('Artefato local de teste inválido.')
  const bytes = await readFile(
    resolve(import.meta.dir, `../../../../.cache/multiplayer-sim/${artifact}`),
  )
  return {
    rules,
    kernelBytes: bytes,
    kernelHash: createHash('sha256').update(bytes).digest('hex'),
    simulationId: 'a0000000-0000-4000-8000-000000000001',
    seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
    players: [1, 2, 3, 4],
    hostSlot: 1,
  }
}

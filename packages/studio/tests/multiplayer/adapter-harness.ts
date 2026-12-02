/**
 * Harness comum de adaptadores do Multiplayer (MP-33), entrada do Bun.
 *
 * `verifyAdapter(engineId, mode, target)` roda os cenários com o adaptador OFICIAL do motor, o
 * kernel conferido por `scripts/multiplayer/qualified-kernel.ts` e as regras compiladas do projeto
 * Jogo 2D da família. Os adaptadores defeituosos (`defective-adapters.ts`) usam o mesmo núcleo,
 * mas este arquivo não os importa: o runner de release só alcança o adaptador oficial.
 *
 * O resultado é evidência LOCAL (`scope: 'local'`): não libera combinação no catálogo, não gera
 * `adapter-support.json` e não substitui a homologação online (MP-18/21/22).
 */
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { EngineId, MultiplayerMode } from '@sistemazero/core/multiplayer'
import { gameTwoDRuntime } from '../../src/official-extensions/game-2d/runtime'
import type {
  Adapter,
  Game2dRuntimeBridge,
} from '../../src/official-extensions/multiplayer/adapter-runtime-contract'
import { createGame2dAdapter } from '../../src/official-extensions/multiplayer/adapters/game2d'
import { qualifiedKernel } from '../../src/official-extensions/multiplayer/simulator/__tests__/kernel'
import { compileFamilyRules } from './fixtures'
import { createGame2dWindow, FAMILY_GAME_SCRIPT } from './game2dWindow'
import {
  type AdapterEvidence,
  type AdapterTarget,
  type HarnessEnvironment,
  type RulesVariant,
  runAdapterVerification,
} from './harness-core'

export type { AdapterEvidence, AdapterTarget } from './harness-core'
export { MODES } from './harness-core'

/** Adaptadores oficiais que o harness conhece. Registro de TESTE, não do produto nem do catálogo. */
export const OFFICIAL_ADAPTERS: Partial<
  Record<EngineId, (bridge: Game2dRuntimeBridge) => Adapter>
> = {
  'game-2d': createGame2dAdapter,
}

const studio = resolve(import.meta.dir, '../..')
const ADAPTER_SOURCES = [
  'src/official-extensions/multiplayer/adapter-runtime-contract.ts',
  'src/official-extensions/multiplayer/adapters/game2d.ts',
  'src/official-extensions/multiplayer/adapters/game2dRuntimeBridge.ts',
]
const VARIANTS: readonly RulesVariant[] = [
  'cooperative',
  'turn-based',
  'competitive-action',
  'hybrid',
]

const sha256 = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex')

let environment: Promise<HarnessEnvironment> | undefined

/** Kernel qualificado, regras compiladas e hashes dos artefatos, uma vez por processo. */
export function bunEnvironment(): Promise<HarnessEnvironment> {
  environment ??= (async () => {
    const kernel = await qualifiedKernel()
    const rules = {} as Record<RulesVariant, unknown>
    const hashes: Record<string, string> = {
      kernel: kernel.hash,
      'game-2d-runtime': sha256(gameTwoDRuntime),
    }
    for (const variant of VARIANTS) {
      const compiled = await compileFamilyRules(variant, kernel.hash)
      rules[variant] = compiled.rules
      hashes[`rules:${variant}`] = compiled.manifest.rulesHash
    }
    const sources = await Promise.all(
      ADAPTER_SOURCES.map((path) => readFile(resolve(studio, path), 'utf8')),
    )
    // Fim de linha normalizado: o mesmo hash no Windows (CRLF na cópia de trabalho) e no CI.
    hashes['game-2d-adapter'] = sha256(sources.join('\n').replace(/\r\n/g, '\n'))
    return {
      name: 'bun-window-falsa',
      kernel,
      rules,
      createWindow: () => createGame2dWindow(FAMILY_GAME_SCRIPT),
      artifactHashes: hashes,
    }
  })()
  return environment
}

export async function verifyAdapter(
  engineId: EngineId,
  mode: MultiplayerMode,
  target: AdapterTarget,
  options: { scenarios?: readonly string[] } = {},
): Promise<AdapterEvidence> {
  const create = OFFICIAL_ADAPTERS[engineId]
  return runAdapterVerification({
    engineId,
    mode,
    target,
    adapter: create ? { name: 'official', create } : null,
    environment: await bunEnvironment(),
    scenarios: options.scenarios,
  })
}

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
import type { EngineId, MultiplayerMode, PlayerSlot } from '@sistemazero/core/multiplayer'
import { gameTwoDRuntime } from '../../src/official-extensions/game-2d/runtime'
import { gameKitRuntime } from '../../src/official-extensions/game-2d-advanced/runtime'
import { gameThreeDRuntime } from '../../src/official-extensions/game-3d/runtime'
import { createGame2dAdapter } from '../../src/official-extensions/multiplayer/adapters/game2d'
import { createGame2dAdvancedAdapter } from '../../src/official-extensions/multiplayer/adapters/game2dAdvanced'
import { GAME_2D_ADVANCED_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/game2dAdvancedPhysics'
import { createGame3dAdapter } from '../../src/official-extensions/multiplayer/adapters/game3d'
import { GAME_3D_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/game3dPresentation'
import { qualifiedKernel } from '../../src/official-extensions/multiplayer/simulator/__tests__/kernel'
import { compileFamilyRules, type FamilyEngine } from './fixtures'
import { createAdvancedPresentation } from './game2dAdvancedPresentation'
import { createGame2dWindow, FAMILY_GAME_SCRIPT } from './game2dWindow'
import { createThreePresentation } from './game3dPresentation'
import {
  type AdapterEvidence,
  type AdapterTarget,
  type AdapterUnderTest,
  bridgeForEngine,
  type HarnessEnvironment,
  type RulesVariant,
  runAdapterVerification,
} from './harness-core'

export type { AdapterEvidence, AdapterTarget } from './harness-core'
export { MODES } from './harness-core'

/** Adaptadores oficiais que o harness conhece. Registro de TESTE, não do produto nem do catálogo. */
export const OFFICIAL_ADAPTERS: Partial<Record<EngineId, AdapterUnderTest['create']>> = {
  'game-2d': (bridge) => createGame2dAdapter(bridgeForEngine(bridge, 'game-2d')),
  'game-2d-advanced': (bridge) =>
    createGame2dAdvancedAdapter(bridgeForEngine(bridge, 'game-2d-advanced')),
  'game-3d': (bridge) => createGame3dAdapter(bridgeForEngine(bridge, 'game-3d')),
}

const studio = resolve(import.meta.dir, '../..')
const ADAPTER_SOURCES = [
  'src/official-extensions/multiplayer/adapter-runtime-contract.ts',
  'src/official-extensions/multiplayer/adapters/game2d.ts',
  'src/official-extensions/multiplayer/adapters/replicaAdapter.ts',
  'src/official-extensions/multiplayer/adapters/game2dRuntimeBridge.ts',
]
const VARIANTS: readonly RulesVariant[] = [
  'cooperative',
  'turn-based',
  'competitive-action',
  'hybrid',
]

const sha256 = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex')

const environments = new Map<FamilyEngine, Promise<HarnessEnvironment>>()

/** Kernel qualificado, regras compiladas e hashes dos artefatos, uma vez por processo. */
export function bunEnvironment(engine: FamilyEngine = 'game-2d'): Promise<HarnessEnvironment> {
  const existing = environments.get(engine)
  if (existing) return existing
  const environment: Promise<HarnessEnvironment> = (async () => {
    if (engine !== 'game-2d' && !globalThis.document) {
      const { GlobalRegistrator } = await import('@happy-dom/global-registrator')
      GlobalRegistrator.register({ settings: { disableIframePageLoading: true } })
    }
    const kernel = await qualifiedKernel()
    const rules = {} as Record<RulesVariant, unknown>
    const hashes: Record<string, string> = {
      kernel: kernel.hash,
      [`${engine}-runtime`]: sha256(
        engine === 'game-2d'
          ? gameTwoDRuntime
          : engine === 'game-3d'
            ? gameThreeDRuntime
            : gameKitRuntime,
      ),
    }
    for (const variant of VARIANTS) {
      const compiled = await compileFamilyRules(variant, kernel.hash, engine)
      rules[variant] = compiled.rules
      hashes[`rules:${variant}`] = compiled.manifest.rulesHash
    }
    const sources = await Promise.all(
      (engine === 'game-2d'
        ? ADAPTER_SOURCES
        : engine === 'game-3d'
          ? [
              'src/official-extensions/multiplayer/adapter-runtime-contract.ts',
              'src/official-extensions/multiplayer/adapters/replicaAdapter.ts',
              'src/official-extensions/multiplayer/adapters/game3d.ts',
              'src/official-extensions/multiplayer/adapters/game3dRuntimeBridge.ts',
              'src/official-extensions/multiplayer/adapters/game3dPresentation.ts',
            ]
          : [
              'src/official-extensions/multiplayer/adapter-runtime-contract.ts',
              'src/official-extensions/multiplayer/adapters/replicaAdapter.ts',
              'src/official-extensions/multiplayer/adapters/game2dAdvanced.ts',
              'src/official-extensions/multiplayer/adapters/game2dAdvancedRuntimeBridge.ts',
              'src/official-extensions/multiplayer/adapters/game2dAdvancedPhysics.ts',
            ]
      ).map((path) => readFile(resolve(studio, path), 'utf8')),
    )
    // Fim de linha normalizado: o mesmo hash no Windows (CRLF na cópia de trabalho) e no CI.
    hashes[`${engine}-adapter`] = sha256(sources.join('\n').replace(/\r\n/g, '\n'))
    return {
      engineId: engine,
      ...(engine === 'game-3d'
        ? {
            descriptor: GAME_3D_PRESENTATION,
            createPresentation: (_slot: PlayerSlot, rules: unknown) =>
              createThreePresentation(rules),
          }
        : engine === 'game-2d-advanced'
          ? {
              descriptor: GAME_2D_ADVANCED_PRESENTATION,
              createPresentation: (_slot: PlayerSlot, rules: unknown) =>
                createAdvancedPresentation(rules),
            }
          : {}),
      name: 'bun-window-falsa',
      kernel,
      rules,
      createWindow: () => createGame2dWindow(FAMILY_GAME_SCRIPT),
      artifactHashes: hashes,
    }
  })()
  environments.set(engine, environment)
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
    environment: await bunEnvironment(
      engineId === 'game-2d-advanced' || engineId === 'game-3d' ? engineId : 'game-2d',
    ),
    scenarios: options.scenarios,
  })
}

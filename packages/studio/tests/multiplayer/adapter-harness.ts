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
import { gameKit3DRuntime } from '../../src/official-extensions/game-3d-advanced/runtime'
import { createGame2dAdapter } from '../../src/official-extensions/multiplayer/adapters/game2d'
import { createGame2dAdvancedAdapter } from '../../src/official-extensions/multiplayer/adapters/game2dAdvanced'
import { GAME_2D_ADVANCED_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/game2dAdvancedPhysics'
import { createGame3dAdapter } from '../../src/official-extensions/multiplayer/adapters/game3d'
import { createGame3dAdvancedAdapter } from '../../src/official-extensions/multiplayer/adapters/game3dAdvanced'
import { GAME_3D_ADVANCED_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/game3dAdvancedPresentation'
import { GAME_3D_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/game3dPresentation'
import { createPythonPgzeroAdapter } from '../../src/official-extensions/multiplayer/adapters/pythonPgzero'
import { createPythonPygameAdapter } from '../../src/official-extensions/multiplayer/adapters/pythonPygame'
import { createPythonRaylib2dAdapter } from '../../src/official-extensions/multiplayer/adapters/pythonRaylib2d'
import { createPythonRaylib3dAdapter } from '../../src/official-extensions/multiplayer/adapters/pythonRaylib3d'
import { createPythonTurtleAdapter } from '../../src/official-extensions/multiplayer/adapters/pythonTurtle'
import { createWorld3dAdapter } from '../../src/official-extensions/multiplayer/adapters/world3d'
import { WORLD_3D_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/world3dPresentation'
import { qualifiedKernel } from '../../src/official-extensions/multiplayer/simulator/__tests__/kernel'
import { world3DRuntime } from '../../src/official-extensions/world-3d/runtime'
import { ENEMY_PARITY_SEGMENTS, measureControllerParity, PARITY_SEGMENTS } from './controllerParity'
import { compileFamilyRules, type FamilyEngine } from './fixtures'
import { createAdvancedPresentation } from './game2dAdvancedPresentation'
import { createGame2dWindow, FAMILY_GAME_SCRIPT } from './game2dWindow'
import { createThreeAdvancedPresentation } from './game3dAdvancedPresentation'
import { createThreePresentation } from './game3dPresentation'
import {
  type AdapterEvidence,
  type AdapterTarget,
  type AdapterUnderTest,
  bridgeForEngine,
  type HarnessEnvironment,
  type RulesVariant,
  runAdapterVerification,
  type VerificationRequest,
} from './harness-core'
import { prepareProTarget } from './proTarget'
import { isPythonFamilyEngine, pythonEnvironment } from './pythonHarness'
import { verifyWebExport } from './webExportTarget'
import { createWorldPresentation } from './world3dPresentation'

export type { AdapterEvidence, AdapterTarget } from './harness-core'
export { MODES } from './harness-core'

/** Adaptadores oficiais que o harness conhece. Registro de TESTE, não do produto nem do catálogo. */
export const OFFICIAL_ADAPTERS: Partial<Record<EngineId, AdapterUnderTest['create']>> = {
  'game-2d': (bridge) => createGame2dAdapter(bridgeForEngine(bridge, 'game-2d')),
  'game-2d-advanced': (bridge) =>
    createGame2dAdvancedAdapter(bridgeForEngine(bridge, 'game-2d-advanced')),
  'game-3d': (bridge) => createGame3dAdapter(bridgeForEngine(bridge, 'game-3d')),
  'game-3d-advanced': (bridge) =>
    createGame3dAdvancedAdapter(bridgeForEngine(bridge, 'game-3d-advanced')),
  'world-3d': (bridge) => createWorld3dAdapter(bridgeForEngine(bridge, 'world-3d')),
  // Os cinco motores Python (MP-39 a MP-43): a mesma base de réplicas, cada um com a sua ponte.
  'python-turtle': (bridge) => createPythonTurtleAdapter(bridgeForEngine(bridge, 'python-turtle')),
  'python-pgzero': (bridge) => createPythonPgzeroAdapter(bridgeForEngine(bridge, 'python-pgzero')),
  'python-pygame': (bridge) => createPythonPygameAdapter(bridgeForEngine(bridge, 'python-pygame')),
  'python-raylib-2d': (bridge) =>
    createPythonRaylib2dAdapter(bridgeForEngine(bridge, 'python-raylib-2d')),
  'python-raylib-3d': (bridge) =>
    createPythonRaylib3dAdapter(bridgeForEngine(bridge, 'python-raylib-3d')),
}

const studio = resolve(import.meta.dir, '../..')
const RUNTIMES: Record<FamilyEngine, string> = {
  'game-2d': gameTwoDRuntime,
  'game-2d-advanced': gameKitRuntime,
  'game-3d': gameThreeDRuntime,
  'game-3d-advanced': gameKit3DRuntime,
  'world-3d': world3DRuntime,
}
const ADAPTER_MODULES: Record<FamilyEngine, readonly string[]> = {
  'world-3d': ['world3d', 'world3dRuntimeBridge', 'world3dPresentation', 'game3dPresentation'],
  'game-2d': ['game2d', 'game2dRuntimeBridge'],
  'game-2d-advanced': [
    'game2dAdvanced',
    'game2dAdvancedRuntimeBridge',
    'game2dAdvancedPhysics',
    'game2dAdvancedCampaign',
  ],
  'game-3d': ['game3d', 'game3dRuntimeBridge', 'game3dPresentation'],
  'game-3d-advanced': [
    'game3dAdvanced',
    'game3dAdvancedRuntimeBridge',
    'game3dAdvancedPresentation',
    'game3dPresentation',
  ],
}
const PRESENTATIONS = {
  'world-3d': { descriptor: WORLD_3D_PRESENTATION, create: createWorldPresentation },
  'game-2d-advanced': {
    descriptor: GAME_2D_ADVANCED_PRESENTATION,
    create: createAdvancedPresentation,
  },
  'game-3d': { descriptor: GAME_3D_PRESENTATION, create: createThreePresentation },
  'game-3d-advanced': {
    descriptor: GAME_3D_ADVANCED_PRESENTATION,
    create: createThreeAdvancedPresentation,
  },
}
const VARIANTS: readonly RulesVariant[] = [
  'cooperative',
  'turn-based',
  'competitive-action',
  'hybrid',
]

const sha256 = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex')

const environments = new Map<string, Promise<HarnessEnvironment>>()

/**
 * Kernel qualificado, regras compiladas e hashes dos artefatos, uma vez por processo e alvo. No
 * alvo `pro` (MP-44), o runtime e as regras vêm do projeto convertido para o Pro (`proTarget.ts`).
 */
export function bunEnvironment(
  engine: FamilyEngine = 'game-2d',
  target: 'browser' | 'pro' = 'browser',
): Promise<HarnessEnvironment> {
  const key = `${engine}|${target}`
  const existing = environments.get(key)
  if (existing) return existing
  const environment: Promise<HarnessEnvironment> = (async () => {
    if (engine !== 'game-2d' && !globalThis.document) {
      const { GlobalRegistrator } = await import('@happy-dom/global-registrator')
      GlobalRegistrator.register({ settings: { disableIframePageLoading: true } })
    }
    const kernel = await qualifiedKernel()
    const parity = new Map<MultiplayerMode, ReturnType<typeof measureControllerParity>>()
    let rules = {} as Record<RulesVariant, unknown>
    const hashes: Record<string, string> = {
      kernel: kernel.hash,
      [`${engine}-runtime`]: sha256(RUNTIMES[engine]),
    }
    for (const variant of VARIANTS) {
      const compiled = await compileFamilyRules(variant, kernel.hash, engine)
      rules[variant] = compiled.rules
      hashes[`rules:${variant}`] = compiled.manifest.rulesHash
      if (compiled.world3dMap) {
        hashes[`terrain:${variant}`] = compiled.world3dMap.terrainHash
        hashes[`geometry:${variant}`] = compiled.world3dMap.geometryHash
      }
    }
    const classicRules = Object.fromEntries(
      VARIANTS.map((variant) => [variant, hashes[`rules:${variant}`] ?? '']),
    ) as Record<RulesVariant, string>
    const pro =
      target === 'pro' ? await prepareProTarget(engine, kernel.hash, VARIANTS, classicRules) : null
    if (pro) {
      // As regras do servidor e o runtime dos cenários vêm do projeto Pro.
      rules = { ...rules, ...pro.rules }
      hashes[`${engine}-runtime`] = sha256(pro.runtime)
      Object.assign(hashes, pro.hashes)
    }
    const runtime = pro?.runtime
    const sources = await Promise.all(
      [
        'src/official-extensions/multiplayer/adapter-runtime-contract.ts',
        'src/official-extensions/multiplayer/adapters/replicaAdapter.ts',
        '../multiplayer-client/src/prediction/effects.ts',
        '../multiplayer-client/src/prediction/error.ts',
        ...ADAPTER_MODULES[engine].map(
          (module) => `src/official-extensions/multiplayer/adapters/${module}.ts`,
        ),
        // O mapa com o cenário do Molda (MP-38) mora à parte do mapa, carregado sob demanda.
        ...(engine === 'world-3d'
          ? [
              'src/official-extensions/world-3d/multiplayerMap.ts',
              'src/official-extensions/world-3d/multiplayerSceneMap.ts',
            ]
          : []),
      ].map((path) => readFile(resolve(studio, path), 'utf8')),
    )
    // Fim de linha normalizado: o mesmo hash no Windows (CRLF na cópia de trabalho) e no CI.
    hashes[`${engine}-adapter`] = sha256(sources.join('\n').replace(/\r\n/g, '\n'))
    return {
      engineId: engine,
      target,
      ...(pro ? { targetChecks: pro.checks } : {}),
      ...(engine === 'game-2d-advanced'
        ? {
            // MP-35: a aventura compilada para o kernel anda como a campanha individual.
            async engineChecks(mode: MultiplayerMode) {
              // Uma medida por modo e processo: os cenários e o teste do plano leem a mesma. Os
              // trechos dos inimigos (MP-35, parte 2) entram junto: o herói e cada inimigo a 1 px.
              let measured = parity.get(mode)
              if (!measured) {
                measured = measureControllerParity(kernel, mode, [
                  ...PARITY_SEGMENTS,
                  ...ENEMY_PARITY_SEGMENTS,
                ])
                parity.set(mode, measured)
              }
              const report = await measured
              const segments = report.segments
                .map(
                  (segment) =>
                    `${segment.name} (${segment.kind}): ${segment.maxDx.toFixed(2)} × ${segment.maxDy.toFixed(2)} px${segment.kind === 'inimigo' ? `, inimigos ${segment.enemyMaxDx.toFixed(2)} × ${segment.enemyMaxDy.toFixed(2)} px` : ''}${segment.passed ? '' : ' REPROVOU'}`,
                )
                .join('; ')
              return [
                {
                  name: 'controller-parity' as const,
                  passed: report.passed,
                  detail: `tolerância ${report.tolerancePx} px em todos os trechos (controle, contato, peças e inimigos); ${segments}`,
                },
              ]
            },
          }
        : {}),
      ...(engine === 'game-2d'
        ? {}
        : {
            descriptor: PRESENTATIONS[engine].descriptor,
            createPresentation: (_slot: PlayerSlot, rules: unknown) =>
              PRESENTATIONS[engine].create(rules, runtime),
          }),
      name: 'bun-window-falsa',
      kernel,
      rules,
      createWindow: () => createGame2dWindow(FAMILY_GAME_SCRIPT, false, runtime),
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
  options: Pick<VerificationRequest, 'scenarios' | 'beforeScenario'> = {},
): Promise<AdapterEvidence> {
  // MP-50: a cópia exportada não roda cenários; a partida online dela é a do player oficial.
  if (target === 'web-export' && !options.scenarios) return verifyWebExport(engineId, mode)
  const create = OFFICIAL_ADAPTERS[engineId]
  return runAdapterVerification({
    engineId,
    mode,
    target,
    adapter: create ? { name: 'official', create } : null,
    environment: isPythonFamilyEngine(engineId)
      ? await pythonEnvironment(engineId)
      : await bunEnvironment(
          engineId in RUNTIMES ? (engineId as FamilyEngine) : 'game-2d',
          target === 'pro' && engineId in RUNTIMES ? 'pro' : 'browser',
        ),
    scenarios: options.scenarios,
    beforeScenario: options.beforeScenario,
  })
}

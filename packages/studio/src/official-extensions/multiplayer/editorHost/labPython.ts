/**
 * O que o laboratório entrega ao Turtle (Etapa 4.1), tirado só das regras compiladas e da
 * distribuição Python do projeto: o descritor do motor para o compilador e a apresentação
 * transitória das réplicas (`turtleFramePresentation.ts`), que o quadro protegido confere de novo.
 *
 * Nada aqui vem da partida nem de outro jogador, e nada vai para o documento do projeto.
 */
import {
  type EngineDescriptor,
  multiplayerActionChannel,
  type RulesArtifact,
} from '@sistemazero/core/multiplayer'
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer/compiler-contract'
import type { StudioRuntimeSelection } from '@sistemazero/core/studio/project-environment'
import {
  type StudioRuntimeCatalog,
  selectStudioRuntimeRelease,
} from '@sistemazero/core/studio/runtime-catalog'
import { PYTHON_TURTLE_PRESENTATION } from '../adapters/pythonTurtlePresentation'
import type { PythonTurtleAppearance } from '../adapters/pythonTurtleRuntimeBridge'
import { simulatorControls } from '../simulator/rulesControls'
import { LabProblem } from './labInputs'

/**
 * O motor Turtle é a distribuição Python que o projeto roda: o hash dela identifica o motor, como
 * o hash do runtime completo identifica um motor JavaScript (`labEngineDescriptor`). Serve à sala
 * local e nunca sai do navegador; o inventário aprovado da publicação é outro (MP-26/27).
 */
export function labTurtleDescriptor(
  installedVersion: string,
  runtimeManifestSha256: string,
): EngineDescriptor {
  if (!/^[a-f0-9]{64}$/.test(runtimeManifestSha256))
    throw new LabProblem('engine', 'O projeto não tem uma distribuição Python aprovada.')
  return {
    engineId: 'python-turtle',
    language: 'python',
    engineVersion: installedVersion,
    adapterVersion: MULTIPLAYER_AUTHORING_VERSION,
    engineHash: runtimeManifestSha256,
    protocolVersion: 1,
  }
}

/**
 * A release Python do projeto declara o Multiplayer desta versão? Sem isso a execução recusaria a
 * extensão (`resolveStudioProjectCapabilities`); o laboratório diz antes.
 */
export function pythonReleaseOpensMultiplayer(
  catalog: StudioRuntimeCatalog | null | undefined,
  runtime: StudioRuntimeSelection | null | undefined,
): boolean {
  const release = catalog && runtime ? selectStudioRuntimeRelease(catalog, runtime) : null
  return Boolean(
    release?.manifest.extensions.some(
      (entry) =>
        entry.id === 'multiplayer' && entry.versions.includes(MULTIPLAYER_AUTHORING_VERSION),
    ),
  )
}

const SIZE = { turtle: 12, marker: 10 } as const
const WORLD_COLOR = '#fbbf24'
const PLAYER_COLOR = '#38bdf8'
/** As teclas de ação do laboratório, na ordem dos botões (as setas e WASD já movem). */
const ACTION_KEYS = [' ', 'e'] as const

const clampSize = (value: number) => Math.max(1, Math.min(64, Math.round(value)))

/**
 * Aparência das réplicas pelo catálogo de entidades: quem é de jogador é uma tartaruga (a da
 * criança, vinculada, desenha a si mesma), e o mundo vira marcador com o tamanho do primeiro
 * colisor, na escala da ponte do Turtle. Os controles são os mesmos do painel de teste: a ação
 * de movimento e até duas ações sem argumento, em Espaço e E.
 */
export function labTurtlePresentation(rules: RulesArtifact): string {
  const scale = PYTHON_TURTLE_PRESENTATION.unitsPerKernelUnit
  const assets = new Map(rules.assets.map((asset) => [asset.id, asset]))
  const appearance: PythonTurtleAppearance[] = rules.entities.map((entity) => {
    if (entity.owner === 'player') return { role: 'turtle', size: SIZE.turtle, colorField: null }
    const asset = entity.colliders[0] ? assets.get(entity.colliders[0].assetId) : undefined
    const size =
      asset?.kind === 'box'
        ? Math.max(asset.halfExtents[0], asset.halfExtents[1]) * 2 * scale
        : asset?.kind === 'sphere' || asset?.kind === 'capsule'
          ? asset.radius * 2 * scale
          : SIZE.marker
    return { role: 'marker', shape: 'circle', size: clampSize(size), color: WORLD_COLOR }
  })
  const controls = simulatorControls(rules)
  const moving = controls.movement
    ? rules.actions.find((action) => action.id === controls.movement?.action)
    : undefined
  const movement =
    controls.movement && controls.movement.axes === 2 && moving
      ? multiplayerActionChannel(moving) === 'movement'
        ? { action: controls.movement.action, arity: controls.movement.arity, axes: 2 as const }
        : null
      : null
  const buttons = controls.buttons.slice(0, ACTION_KEYS.length)
  return JSON.stringify({
    version: 1,
    appearance,
    palette: [PLAYER_COLOR],
    drawingBudget: 0,
    controls: {
      movement,
      buttons,
      keys: Object.fromEntries(buttons.map((button, index) => [ACTION_KEYS[index], button])),
    },
  })
}

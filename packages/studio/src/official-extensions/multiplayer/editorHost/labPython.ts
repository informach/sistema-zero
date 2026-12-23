/**
 * O que o laboratório entrega aos motores Python (Turtle na Etapa 4.1; Pygame Zero; pygame-ce na
 * MP-41; Raylib 2D e 3D nas MP-42/43), tirado só das regras compiladas e da distribuição Python do
 * projeto: o descritor do motor
 * para o compilador e a apresentação transitória das réplicas (`turtleFramePresentation.ts`,
 * `pgzeroFramePresentation.ts`), que o quadro protegido confere de novo.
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
import { PYTHON_MULTIPLAYER_ENGINE_FEATURES } from '../../../runtime/python/multiplayer/engineFeatures'
import {
  type PythonCanvasAppearance,
  pythonCanvasShapes,
} from '../adapters/pythonCanvasRuntimeBridge'
import { PYTHON_TURTLE_PRESENTATION } from '../adapters/pythonTurtlePresentation'
import type { PythonTurtleAppearance } from '../adapters/pythonTurtleRuntimeBridge'
import { simulatorControls } from '../simulator/rulesControls'
import { LabProblem, type LabPythonEngineId } from './labInputs'

/**
 * O recurso da distribuição Python que traz a execução protegida de cada motor com a partida
 * (`runtime/python/multiplayer/engineFeatures.ts`, o mesmo que a sessão do anfitrião confere). Uma
 * release sem o recurso do motor continua recusando aquele motor com `python-runtime`, antes de
 * abrir sala ou quadro.
 */
export { PYTHON_MULTIPLAYER_ENGINE_FEATURES }

/**
 * O motor Python é a distribuição Python que o projeto roda: o hash dela identifica o motor, como
 * o hash do runtime completo identifica um motor JavaScript (`labEngineDescriptor`). Serve à sala
 * local e à online (o servidor usa o mesmo descritor) e nunca é o inventário aprovado da
 * publicação (MP-26/27).
 */
export function labPythonDescriptor(
  engineId: LabPythonEngineId,
  installedVersion: string,
  runtimeManifestSha256: string,
): EngineDescriptor {
  if (!/^[a-f0-9]{64}$/.test(runtimeManifestSha256))
    throw new LabProblem('engine', 'O projeto não tem uma distribuição Python aprovada.')
  return {
    engineId,
    language: 'python',
    engineVersion: installedVersion,
    adapterVersion: MULTIPLAYER_AUTHORING_VERSION,
    engineHash: runtimeManifestSha256,
    protocolVersion: 1,
  }
}

/**
 * A release Python do projeto abre a partida deste motor? Ela precisa declarar o Multiplayer desta
 * versão e o motor (sem isso a execução recusaria a extensão, `resolveStudioProjectCapabilities`)
 * e a distribuição dela precisa trazer a execução protegida do motor. O laboratório diz antes.
 */
export function pythonReleaseOpensMultiplayer(
  catalog: StudioRuntimeCatalog | null | undefined,
  runtime: StudioRuntimeSelection | null | undefined,
  engineId: LabPythonEngineId,
): boolean {
  const feature = PYTHON_MULTIPLAYER_ENGINE_FEATURES[engineId]
  const release = catalog && runtime ? selectStudioRuntimeRelease(catalog, runtime) : null
  if (!release || !feature) return false
  const extensions = release.manifest.extensions
  return (
    extensions.some(
      (entry) =>
        entry.id === 'multiplayer' && entry.versions.includes(MULTIPLAYER_AUTHORING_VERSION),
    ) &&
    extensions.some((entry) => entry.id === engineId) &&
    (release.manifest.python?.features.includes(feature) ?? false)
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

const PGZERO_WORLD_COLOR = '#fbbf24'

/**
 * Pygame Zero: o mesmo desenho do Turtle, na camada da partida do renderizador (MP-40). Quem é de
 * jogador é um ator de pessoa (cor, padrão e nome pela vaga; a imagem vem do Actor da criança
 * quando o vínculo nativo existir), e o mundo vira item com a cor do laboratório; o tamanho é
 * sempre o do primeiro collider, que a ponte lê das regras. Os controles são os do painel de
 * teste: a ação de movimento e até duas ações sem argumento, em Espaço e E (as setas, WASD e C,
 * da câmera, já são da ponte).
 */
export function labPgzeroPresentation(rules: RulesArtifact): string {
  return labCanvasPresentation(rules)
}

/**
 * pygame-ce: a mesma camada e os mesmos controles do Pygame Zero. A tela do pygame-ce chega em
 * pixels e a camada nunca recebe as imagens do jogo: quem é de jogador é o formato do collider
 * (cor, padrão e nome pela vaga) até o Sprite da criança ser vinculado; aí o jogo desenha o
 * Sprite e a camada deixa só o anel e o nome.
 */
export function labPygamePresentation(rules: RulesArtifact): string {
  return labCanvasPresentation(rules)
}

/**
 * Raylib 2D e 3D: a mesma camada e os mesmos controles do pygame-ce, por cima do WebGL do Raylib.
 * O jogo desenha o próprio personagem: quem é de jogador é o formato do collider (cor, padrão e
 * nome pela vaga) até o struct da criança ser vinculado; aí só o anel e o nome. No 3D o movimento
 * pode ter três eixos (x, y, z) e a camada projeta com a câmera do jogo.
 */
export function labRaylibPresentation(rules: RulesArtifact): string {
  return labCanvasPresentation(rules)
}

function labCanvasPresentation(rules: RulesArtifact): string {
  // No mundo 3D o cenário parado e sólido (chão, paredes, rampas) é desenhado pelo jogo da
  // criança: a camada projetada por cima dele só esconderia a cena. Sensores parados (moedas,
  // espinhos) continuam na camada: eles mudam pela partida.
  const shapes = pythonCanvasShapes(rules)
  const appearance: PythonCanvasAppearance[] = rules.entities.map((entity, index) =>
    entity.owner === 'player'
      ? { role: 'player' }
      : rules.dimension === '3d' &&
          ((entity.bodyKind === 'static' && !entity.physics.sensor) || !shapes[index])
        ? { role: 'item', color: PGZERO_WORLD_COLOR, pattern: 'solid', scenery: true }
        : { role: 'item', color: PGZERO_WORLD_COLOR, pattern: 'solid' },
  )
  const controls = simulatorControls(rules)
  const moving = controls.movement
    ? rules.actions.find((action) => action.id === controls.movement?.action)
    : undefined
  // Três eixos só no mundo 3D (Raylib 3D); nas telas 2D, dois.
  const axes = controls.movement?.axes
  const movement =
    controls.movement &&
    moving &&
    (axes === 2 || (axes === 3 && rules.dimension === '3d')) &&
    multiplayerActionChannel(moving) === 'movement'
      ? { action: controls.movement.action, arity: controls.movement.arity, axes }
      : null
  const buttons = controls.buttons.slice(0, ACTION_KEYS.length)
  return JSON.stringify({
    version: 1,
    appearance,
    palette: [PLAYER_COLOR],
    controls: {
      movement,
      buttons,
      keys: Object.fromEntries(buttons.map((button, index) => [ACTION_KEYS[index], button])),
    },
  })
}

/** A apresentação transitória do motor Python da partida, conferida de novo no quadro protegido. */
export function labPythonPresentation(engineId: LabPythonEngineId, rules: RulesArtifact): string {
  if (engineId === 'python-pgzero') return labPgzeroPresentation(rules)
  if (engineId === 'python-pygame') return labPygamePresentation(rules)
  if (engineId === 'python-raylib-2d' || engineId === 'python-raylib-3d')
    return labRaylibPresentation(rules)
  return labTurtlePresentation(rules)
}

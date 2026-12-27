import { creatorBandDeProjeto, creatorBandLayout } from '@sistemazero/core/creator-tools'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { Caixinha } from '@sistemazero/ui/kids'
import { type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { COPY } from '../../../core/copy'
import { SCENE_PAINT_COPY } from '../../../core/scenePaintCopy'
import { SCENE_SHELL_COPY } from '../../../core/sceneShellCopy'
import type { MoldaSceneDocument } from '../../../scene/document'
import type { ScenePaintRgba, ScenePaintTarget } from '../../../scene/imagePaint'
import {
  readSceneMeasurementStep,
  SCENE_MEASUREMENT_STEP_DEFAULT,
  SCENE_MEASUREMENT_STEPS,
  type SceneMeasurementStep,
} from '../../../scene/measurementStep'
import type { SceneComponentSelection } from '../../../scene/meshComponents'
import type { SceneSkinPaintSettings } from '../../../scene/skinPaint'
import type { SceneAnimationPlayer } from '../../../state/SceneAnimationPlayer'
import type { SceneAnimationPoseGesture } from '../../../state/SceneAnimationPoseGesture'
import type { SceneFlipbookPlayer } from '../../../state/SceneFlipbookPlayer'
import type { SceneSkinPaintSession } from '../../../state/sceneSkinPaintSession'
import type { SceneSkinWeightTarget } from '../../../viewport/SceneSkinWeightOverlay'
import type {
  SceneGuideInput,
  ScenePaintActions,
  SceneTransformActions,
  SceneTransformTool,
  SceneViewportFactory,
  SceneViewportPort,
} from '../../../viewport/sceneViewportTypes'
import { CAMERA_VIEWS, type CameraView } from '../../../viewport/types'
import { useMoldaToolAccess } from '../../toolAccess'
import { Button } from '../../ui/Button'
import { Dialog, isMoldaDialogOpen } from '../../ui/Dialog'
import {
  ArrowBigUpDash,
  Camera,
  ChevronDown,
  Grid3x3,
  Lasso,
  Lightbulb,
  type LucideIcon,
  Maximize2,
  Minus,
  MousePointer2,
  Move,
  Move3d,
  Plus,
  Rotate3d,
  RotateCw,
  Scale3d,
  Scan,
  ScanEye,
  SlidersHorizontal,
  SquareDashedMousePointer,
  SquaresIntersect,
  X,
} from '../../ui/icons'
import { isTypingTarget } from '../../ui/interaction'
import { useMediaQuery } from '../../ui/useMediaQuery'
import { ReferenceImageGuide } from '../model/ReferenceImageGuide'
import { SceneAnimationPoseControls } from './SceneAnimationPoseControls'
import { SceneFirstSteps } from './SceneFirstSteps'
import { type SceneSkinBrushMode, SceneSkinPaintControls } from './SceneSkinPaintControls'
import { SceneSkinWeightMapControls } from './SceneSkinWeightMapControls'
import { SceneStageDropdown } from './SceneStageDropdown'
import { SceneTile } from './SceneTile'
import { Sem3D } from './Sem3D'
import { sceneCommand } from './sceneCommandRegistry'
import { useCanvasHints } from './useCanvasHints'
import { useSceneViewport } from './useSceneViewport'
import type { SceneWorkshopTool } from './useSceneWorkshop'

type SceneCanvasTool = SceneTransformTool | 'box' | 'lasso' | 'pull'

/**
 * Onde a CASCA quer cada grupo de controles do palco (11/09/2026, as telas-modelo). O palco
 * continua DONO de todo o estado (a ferramenta, a grade, a vista, o passo): ele só desenha os
 * controles por `createPortal` no lugar que a casca preparou. Assim o "Abrir o 3D de novo"
 * (a remontagem do palco) zera tudo como antes, e o Esc do palco segue valendo, porque o
 * evento do React sobe pela árvore de componentes e não pela do DOM.
 *
 * Cada chave tem três estados: AUSENTE (o grupo fica sobre o palco, como no teste que monta o
 * palco sozinho e na aba Animar), `null` (o lugar ainda não montou: nada aparece, para não
 * piscar sobre o palco) e o elemento (o portal).
 */
export interface SceneCanvasSlots {
  /** Os ladrilhos Escolher, Mover, Girar e Mudar tamanho. */
  tools?: HTMLElement | null
  /** A caixa de seleção e o laço ("Mais ferramentas"). Ausente, vão junto das ferramentas. */
  areaTools?: HTMLElement | null
  /** "Mostrar grade" e "Mais ajustes do palco". */
  toggles?: HTMLElement | null
  /** "Vista" e "Enquadrar seleção". */
  view?: HTMLElement | null
  context?: HTMLElement | null
}

interface Props {
  hintControls?: ReactNode
  measurementStep?: SceneMeasurementStep
  onMeasurementStepChange?(step: SceneMeasurementStep): void
  guideInput?: SceneGuideInput | null
  guidePoint?(point: import('../../../core/model').Vec3): void
  previewGuide?: import('../../../viewport/ScenePreviewGuide').ScenePreviewGuideState | null
  /** `frame`: enquadra o modelo inteiro depois de virar a câmera. */
  cameraRequest?: { view: CameraView; frame?: boolean } | null
  reveal?: readonly string[]
  tool?: SceneWorkshopTool
  onToolChange?(tool: SceneWorkshopTool): void
  looking?: boolean
  onLookingChange?(looking: boolean): void
  onHover?(id: string | null): void
  onSampleInk?(color: ScenePaintRgba): void
  document: MoldaSceneDocument
  selection: readonly string[]
  isolation: readonly string[] | null
  /** Em Pintar, o toque numa peça traz a face: `detail.faceId`. */
  onSelect(id: string | null, additive: boolean, detail?: { faceId?: string }): void
  onSelectMany?(ids: readonly string[], additive: boolean): void
  factory?: SceneViewportFactory
  transform?: SceneTransformActions
  transformTools?: readonly Exclude<SceneTransformTool, 'select'>[]
  componentSelection?: SceneComponentSelection | null
  faceExtruding?: boolean
  directPull?: boolean
  facePreviewOpen?: boolean
  onSelectComponent?(id: string | null, additive: boolean): void
  onSelectComponents?(ids: readonly string[], additive: boolean): void
  onEndFaces?(): void
  onInterrupt?(): void
  paintTarget?: ScenePaintTarget | null
  paintScope?: import('../../../viewport/sceneViewportTypes').ScenePaintSurfaceScope | null
  paintGuides?: import('../../../viewport/ScenePaintGuides').ScenePaintGuideSettings | null
  onPaintGridChange?(visible: boolean): void
  onOrganizePaintMap?(): void
  canOrganizePaintMap?: boolean
  paint?: ScenePaintActions
  flipbook: SceneFlipbookPlayer
  animation?: SceneAnimationPlayer
  animationPose?: SceneAnimationPoseGesture
  mode?: 'model' | 'paint' | 'animation'
  /** Show editable bone guides while the bones workspace is open. */
  showBones?: boolean
  /** Espelho de pintura ligado na caixa de ferramentas da aba Pintar. */
  paintMirror?: boolean
  /** O que cobre o palco por um tempo, como a face de perto da aba Pintar. */
  detailPanel?: ReactNode
  onEndPaint?(): void
  skinPaint?: SceneSkinPaintSession
  /** Foto da criação para a galeria; o palco decide quando ela vale. */
  onThumb?(thumb: string | undefined): void
  onViewport?(viewport: SceneViewportPort | null): void
  /** Onde a casca quer os controles; sem ele, tudo flutua sobre o palco (o desenho antigo). */
  slots?: SceneCanvasSlots
  /** O que entra no fim da lista das vistas ("Isolar seleção", que é estado da oficina). */
  viewExtras?: ReactNode
}

const TOOL_ICONS: Record<SceneCanvasTool, LucideIcon> = {
  select: MousePointer2,
  box: SquareDashedMousePointer,
  lasso: Lasso,
  move: Move3d,
  pull: ArrowBigUpDash,
  rotate: Rotate3d,
  scale: Scale3d,
}

const SIMPLE_ICONS = { ...TOOL_ICONS, move: Move, scale: Maximize2, rotate: RotateCw }
const MONTAR_ZOOM = 0.66
const MONTAR_VIEWS = ['front', 'right', 'top', 'free'] as const

const inactiveSubscription = () => () => {}

export function SceneCanvas(props: Props) {
  const [attempt, setAttempt] = useState(0)
  return (
    <SceneCanvasAttempt key={attempt} {...props} onRetry={() => setAttempt((value) => value + 1)} />
  )
}

/** Desenha no lugar da casca; ausente, fica onde está; `null` = ainda não montou. */
function place(
  slot: HTMLElement | null | undefined,
  node: ReactNode,
  inline: () => ReactNode,
): ReactNode {
  if (slot === undefined) return inline()
  return slot ? createPortal(node, slot) : null
}

function SceneCanvasAttempt({
  document,
  selection,
  isolation,
  onSelect,
  onSelectMany,
  factory,
  onRetry,
  transform,
  transformTools = ['move', 'rotate', 'scale'],
  componentSelection = null,
  faceExtruding = false,
  directPull = false,
  facePreviewOpen = false,
  onSelectComponent,
  onSelectComponents,
  onEndFaces,
  onInterrupt,
  paint,
  flipbook,
  animation,
  animationPose,
  mode = 'model',
  showBones = false,
  paintTarget = null,
  paintScope = null,
  paintGuides = null,
  onPaintGridChange,
  onOrganizePaintMap,
  canOrganizePaintMap = false,
  paintMirror = false,
  detailPanel = null,
  onEndPaint,
  skinPaint,
  onThumb,
  onViewport,
  slots,
  viewExtras = null,
  tool: controlledTool,
  onToolChange,
  looking,
  onLookingChange,
  onHover,
  onSampleInk,
  reveal,
  guideInput,
  guidePoint,
  previewGuide,
  cameraRequest,
  hintControls,
  measurementStep,
  onMeasurementStepChange,
}: Props & { onRetry(): void }) {
  const [localTool, setLocalTool] = useState<SceneWorkshopTool>('select')
  const tool = controlledTool ?? localTool
  const setTool = onToolChange ?? setLocalTool
  const [through, setThrough] = useState(false)
  // Raio-X, como no Blender: ver através das peças também alcança o que está atrás.
  const [xray, setXray] = useState(false)
  const [localLook, setLocalLook] = useState(false)
  const [organizePaintOpen, setOrganizePaintOpen] = useState(false)
  const look = looking ?? localLook
  const setLook = onLookingChange ?? setLocalLook
  const [supportGuideOverride, setSupportGuideOverride] = useState<boolean | null>(null)
  const supportGuides = supportGuideOverride ?? (mode === 'animation' || showBones)
  const [brushMode, setBrushMode] = useState<SceneSkinBrushMode>('off')
  const [brushRadius, setBrushRadius] = useState('1')
  const [brushStrength, setBrushStrength] = useState(25)
  const [weightFocus, setWeightFocus] = useState<
    (SceneSkinWeightTarget & { documentId: string }) | null
  >(null)
  const componentNodeId = componentSelection?.nodeId
  const weightSkin = useMemo(
    () =>
      componentNodeId ? document.skins?.find((skin) => skin.nodeId === componentNodeId) : undefined,
    [document.skins, componentNodeId],
  )
  const weightTarget = useMemo(
    () =>
      mode === 'model' &&
      !paintTarget &&
      weightFocus?.documentId === document.id &&
      weightSkin?.nodeId === weightFocus?.nodeId &&
      weightSkin?.joints.some((joint) => joint.nodeId === weightFocus?.jointId)
        ? { nodeId: weightFocus.nodeId, jointId: weightFocus.jointId }
        : null,
    [mode, paintTarget, weightFocus, weightSkin, document.id],
  )
  useEffect(() => {
    if (weightFocus && !weightTarget) setWeightFocus(null)
    if (!weightTarget) setBrushMode('off')
  }, [weightFocus, weightTarget])
  const hasWeightTarget = weightTarget !== null
  const skinPaintSettings = useMemo<SceneSkinPaintSettings | null>(() => {
    const radius = Number(brushRadius)
    return skinPaint &&
      hasWeightTarget &&
      !facePreviewOpen &&
      brushMode !== 'off' &&
      Number.isFinite(radius) &&
      radius > 0 &&
      Number.isFinite(brushStrength)
      ? { mode: brushMode, radius, strength: brushStrength / 100 }
      : null
  }, [skinPaint, hasWeightTarget, facePreviewOpen, brushMode, brushRadius, brushStrength])
  const canAnimate = useSyncExternalStore(
    animation?.subscribe ?? inactiveSubscription,
    () => {
      const snapshot = animation?.getSnapshot()
      return (
        mode === 'animation' &&
        !!animationPose &&
        snapshot?.source?.document === document &&
        !snapshot.source.preview &&
        !snapshot.playing &&
        !snapshot.error
      )
    },
    () => false,
  )
  const assisting = useSyncExternalStore(
    animationPose?.subscribe ?? inactiveSubscription,
    () => canAnimate && !!animationPose?.getSnapshot().pose?.twoBoneGuide,
    () => false,
  )
  const pendingPose = useSyncExternalStore(
    animationPose?.subscribe ?? inactiveSubscription,
    () => !!animationPose?.getSnapshot().pending,
    () => false,
  )
  const reviewingSet = useSyncExternalStore(
    animationPose?.subscribe ?? inactiveSubscription,
    () => canAnimate && animationPose?.getSnapshot().kind === 'pose-set',
    () => false,
  )
  // O portão: Mover, Girar e Mudar tamanho são `model.pieces` no Modelar e as alças de pose do
  // Animar (`animate.create`); a caixa e o laço, `model.area-select`. Uma ferramenta guardada
  // de outra aba nunca acende a alça numa família trancada (o estado não vaza).
  const { can } = useMoldaToolAccess()
  const allowedTool = (name: SceneCanvasTool) =>
    name === 'select' ||
    (name === 'box' || name === 'lasso'
      ? can('model.area-select')
      : name === 'pull'
        ? can('model.mesh')
        : can(mode === 'animation' ? 'animate.create' : 'model.pieces'))
  // Puxar é uma ferramenta de Faces e Linhas; fora delas a escolha volta a ser Escolher.
  const pullAvailable =
    mode === 'model' && (componentSelection?.mode === 'face' || componentSelection?.mode === 'edge')
  const activeTool =
    look ||
    guideInput?.rig ||
    tool === 'pivot' ||
    tool === 'cut' ||
    tool === 'knife' ||
    mode === 'paint' ||
    (tool === 'pull' && !pullAvailable) ||
    !allowedTool(tool) ||
    reviewingSet ||
    (mode === 'animation' && (!canAnimate || tool === 'box' || tool === 'lasso')) ||
    facePreviewOpen ||
    skinPaintSettings ||
    paintTarget
      ? 'select'
      : (tool === 'move' || tool === 'rotate' || tool === 'scale') && !transformTools.includes(tool)
        ? (transformTools[0] ?? 'select')
        : assisting && (tool === 'rotate' || tool === 'scale')
          ? 'move'
          : tool
  const areaTool = activeTool === 'box' || activeTool === 'lasso' ? activeTool : 'point'
  const view = useSceneViewport({
    document,
    selection,
    isolation,
    select: onSelect,
    hover: onHover,
    guideInput,
    guidePoint,
    sampleInk: !look && mode === 'paint' ? onSampleInk : undefined,
    selectMany: onSelectMany,
    factory,
    transform,
    tool:
      activeTool === 'box' || activeTool === 'lasso'
        ? 'select'
        : activeTool === 'pull'
          ? 'move'
          : activeTool,
    areaTool,
    through: through || xray,
    componentSelection,
    selectComponent: onSelectComponent,
    selectComponents: onSelectComponents,
    onInterrupt,
    paint,
    flipbook,
    animation,
    animationPose: mode === 'animation' ? animationPose : undefined,
    paintTarget: look || onSampleInk ? null : paintTarget,
    paintScope: mode === 'paint' && !look && !onSampleInk ? paintScope : null,
    paintGuides: mode === 'paint' && !look ? paintGuides : null,
    paintMode: look ? 'look' : mode === 'paint' ? 'paint' : 'off',
    paintMirror: mode === 'paint' && paintMirror,
    supportGuides: supportGuides && mode !== 'paint' && !paintTarget && !componentSelection,
    weightTarget,
    skinPaint,
    skinPaintSettings,
    onThumb,
  })
  useEffect(() => {
    onViewport?.(view.viewport)
    return () => onViewport?.(null)
  }, [view.viewport, onViewport])
  useEffect(() => {
    if (reveal?.length) view.viewport?.ensureVisible?.(reveal)
  }, [view.viewport, reveal])
  const cancelPaint = () => {
    skinPaint?.cancel()
    view.viewport?.cancelGesture()
  }
  const [gridVisible, setGridVisible] = useState(true)
  const [localMovementStep, setLocalMovementStep] = useState<SceneMeasurementStep>(
    SCENE_MEASUREMENT_STEP_DEFAULT,
  )
  const movementStep = measurementStep === undefined ? localMovementStep : measurementStep
  const setMovementStep = onMeasurementStepChange ?? setLocalMovementStep
  const [transformSpace, setTransformSpace] = useState<'world' | 'local' | 'pivot'>('world')
  const [animationTransformSpace, setAnimationTransformSpace] = useState<
    'world' | 'local' | 'pivot'
  >('local')
  const selectedPivot =
    selection.length === 1 ? document.nodes.find((node) => node.id === selection[0]) : null
  const pivotSource = selectedPivot?.pivotAxis
    ? `${selectedPivot.id}:${selectedPivot.pivotAxis.join(',')}`
    : null
  useEffect(() => {
    if (!pivotSource) return
    if (mode === 'animation') setAnimationTransformSpace('pivot')
    else setTransformSpace('pivot')
  }, [pivotSource, mode])
  const pivotAvailable = !!pivotSource && !componentSelection
  const chosenSpace = mode === 'animation' ? animationTransformSpace : transformSpace
  const preciseSpace =
    chosenSpace === 'pivot' && !pivotAvailable
      ? mode === 'animation'
        ? 'local'
        : 'world'
      : mode === 'animation' || can('model.precise') || chosenSpace === 'pivot'
        ? chosenSpace
        : 'world'
  const [camera, setCamera] = useState<CameraView>('free')
  useEffect(() => {
    view.viewport?.setPreviewGuide?.(previewGuide ?? null)
  }, [view.viewport, previewGuide])
  useEffect(() => {
    if (cameraRequest) {
      view.viewport?.setView(cameraRequest.view)
      if (cameraRequest.frame) view.viewport?.frame()
      setCamera(cameraRequest.view)
    }
  }, [view.viewport, cameraRequest])
  const copy = COPY.scene
  useEffect(() => {
    view.viewport?.setGridVisible?.(gridVisible)
    view.viewport?.setMovementStep?.(movementStep)
  }, [view.viewport, gridVisible, movementStep])
  useEffect(() => {
    view.viewport?.setXray?.(xray)
  }, [view.viewport, xray])
  useEffect(() => {
    view.viewport?.setTransformSpace?.(preciseSpace)
  }, [view.viewport, preciseSpace])
  useEffect(() => {
    view.viewport?.setFaceExtrusion?.(faceExtruding)
  }, [view.viewport, faceExtruding])
  useEffect(() => {
    view.viewport?.setDirectPull?.(directPull)
  }, [view.viewport, directPull])
  useEffect(() => {
    view.viewport?.setPullTool?.(activeTool === 'pull' ? copy.pull : null)
  }, [view.viewport, activeTool])

  // ── as ferramentas ──────────────────────────────────────────────────────────────────────
  const showTools = mode !== 'paint' && !paintTarget
  const tools = (
    [
      'select',
      'box',
      'lasso',
      'move',
      ...(pullAvailable ? (['pull'] as const) : []),
      'rotate',
      'scale',
    ] as const
  ).filter(
    (name) => (mode === 'model' || (name !== 'box' && name !== 'lasso')) && allowedTool(name),
  )
  const toolLabel = (name: SceneCanvasTool) =>
    name === 'select'
      ? copy.selectTool
      : name === 'box'
        ? copy.selectBox
        : name === 'lasso'
          ? copy.selectLasso
          : copy[name]
  const toolDisabled = (name: SceneCanvasTool) =>
    !view.viewport ||
    (reviewingSet && name !== 'select') ||
    (assisting && (name === 'rotate' || name === 'scale')) ||
    (mode === 'animation' && name !== 'select' && !canAnimate) ||
    (facePreviewOpen && name !== 'select') ||
    (name === 'pull' && !componentSelection?.ids.length) ||
    ((name === 'move' || name === 'rotate' || name === 'scale') &&
      !transformTools.includes(name)) ||
    (componentSelection !== null &&
      (name === 'move' || name === 'rotate' || name === 'scale') &&
      !componentSelection.ids.length) ||
    ((name === 'move' || name === 'rotate' || name === 'scale') && !selection.length)
  const chooseTool = (name: SceneCanvasTool) => {
    cancelPaint()
    // Com a oficina no controle, é ela quem encerra o Olhar, e só quando a troca acontece de
    // fato: uma prévia de pivô ou de divisão pode segurar a troca ("Continuar ajustando").
    if (!onToolChange) setLook(false)
    setBrushMode('off')
    setTool(name)
  }
  const presentation = useCreatorPresentation()
  const simple = mode === 'model' && creatorBandLayout(presentation?.band) !== null && !!slots
  // Reserva espaço para as alças na abertura, sem interferir no zoom escolhido depois.
  const initialView = useRef<SceneViewportPort | null>(null)
  useEffect(() => {
    if (!view.viewport || initialView.current === view.viewport) return
    initialView.current = view.viewport
    if (simple) view.viewport.zoom?.(MONTAR_ZOOM)
  }, [simple, view.viewport])
  const toolTile = (name: SceneCanvasTool) => {
    const key = sceneCommand(`tool.${name}`).shortcut?.display
    return (
      <SceneTile
        key={name}
        icon={simple ? SIMPLE_ICONS[name] : TOOL_ICONS[name]}
        label={toolLabel(name)}
        title={key ? `${toolLabel(name)} (${key})` : undefined}
        aria-keyshortcuts={key}
        pressed={
          !skinPaintSettings && tool !== 'pivot' && tool !== 'cut' && !look && activeTool === name
        }
        disabled={toolDisabled(name)}
        onClick={() => chooseTool(name)}
      />
    )
  }
  const toolButton = (name: SceneCanvasTool) => (
    <Button
      key={name}
      variant="ghost"
      className="px-3 text-sm"
      aria-pressed={
        !skinPaintSettings && tool !== 'pivot' && tool !== 'cut' && !look && activeTool === name
      }
      disabled={toolDisabled(name)}
      onClick={() => chooseTool(name)}
    >
      {toolLabel(name)}
    </Button>
  )
  const isArea = (name: SceneCanvasTool) => name === 'box' || name === 'lasso'
  // O Explorador e o Construtor (propostas visuais de 11/12/2026): as casas da mesa nas bordas do
  // chão, letras nas linhas e números nas colunas (`SceneGroundLabels`).
  const casasNaMesa =
    creatorBandLayout(presentation?.band) === 'explorador' ||
    creatorBandDeProjeto(presentation?.band)
  useEffect(() => {
    view.viewport?.setGroundLabels?.(casasNaMesa)
  }, [view.viewport, casasNaMesa])
  const [expansion, setExpansion] = useState<boolean | null>(null)
  const expandedTools = expansion ?? presentation?.detail === 'expanded'
  const availableMainTools =
    slots?.areaTools === undefined ? tools : tools.filter((name) => !isArea(name))
  const isPrimary = (name: SceneCanvasTool) =>
    (simple && name === 'rotate') ||
    !presentation ||
    presentation.primaryActions.includes(name === 'scale' ? 'size' : name)
  const mainTools = availableMainTools.filter(
    (name) => expandedTools || name === activeTool || isPrimary(name),
  )
  const areaTools = slots?.areaTools === undefined ? [] : tools.filter(isArea)

  // ── a dica do momento ───────────────────────────────────────────────────────────────────
  const touchHint = () => {
    if (!document.nodes.length && can('model.pieces')) return 'Escolha uma forma para começar!'
    if (!selection.length || activeTool === 'select') return 'Toque na peça que você quer mudar.'
    if (activeTool === 'move') return 'Puxe uma bolinha colorida para mover a peça.'
    if (activeTool === 'scale') return 'Toque em Menor ou Maior para mudar o tamanho.'
    if (activeTool === 'rotate') return 'Puxe um arco colorido para girar a peça.'
    return copy.gizmoHint
  }
  const hint = guideInput?.rig
    ? guideInput.rig.hint
      ? guideInput.rig.hint
      : guideInput.rig.enabled
        ? 'Toque para marcar as articulações. Arraste no fundo para olhar.'
        : 'Experimente a dobra pelo painel. Sua criação só muda ao usar a montagem.'
    : tool === 'pivot'
      ? guideInput?.pivot?.snapVertex
        ? 'Toque em um ponto destacado para escolher onde a peça gira.'
        : 'Arraste as alças para mudar onde a peça gira.'
      : tool === 'knife'
        ? guideInput?.knife?.edgesOnly
          ? 'Clique em uma linha para escolher a faixa. Enter aplica; Esc cancela. Arraste para olhar.'
          : 'Clique na superfície para marcar o traçado. Enter aplica; Esc cancela. Arraste para olhar.'
        : tool === 'cut'
          ? 'Marque pontos nas arestas para cortar a peça.'
          : skinPaintSettings
            ? copy.skinPaint.hint
            : mode === 'animation'
              ? reviewingSet
                ? copy.poseSet.review
                : assisting
                  ? copy.twoBone.drag
                  : copy.animationViewportHint
              : componentSelection
                ? areaTool !== 'point'
                  ? copy.componentAreaHint
                  : activeTool === 'select'
                    ? componentSelection.mode === 'face'
                      ? copy.faceHint
                      : copy.componentPickHints[componentSelection.mode]
                    : directPull
                      ? componentSelection.mode === 'face'
                        ? componentSelection.ids.length === 1
                          ? copy.pullDragHint.face
                          : copy.pullDragHint.faces
                        : copy.pullDragHint.edge
                      : (tool === 'select' || tool === 'move') &&
                          ((componentSelection.mode === 'face' &&
                            componentSelection.ids.length === 1) ||
                            (componentSelection.mode === 'edge' &&
                              componentSelection.ids.length > 0))
                        ? copy.componentPullHint(componentSelection.mode)
                        : copy.componentTransformHint
                : areaTool === 'point'
                  ? simple
                    ? touchHint()
                    : copy.gizmoHint
                  : copy.areaHint
  const throughBox = (areaTool !== 'point' || componentSelection) && (
    <Caixinha
      name="selectThrough"
      checked={through || xray}
      disabled={xray}
      onChange={(event) => setThrough(event.target.checked)}
    >
      {skinPaintSettings
        ? copy.skinPaint.through
        : componentSelection
          ? copy.componentThrough
          : copy.selectThrough}
    </Caixinha>
  )
  const paintModes = look && (
    <Button
      className="text-sm"
      aria-pressed={!look}
      disabled={!view.viewport}
      onClick={() => {
        view.viewport?.cancelGesture()
        setLook(false)
      }}
    >
      {mode === 'paint'
        ? 'Voltar a pintar'
        : mode === 'animation'
          ? 'Voltar à pose'
          : 'Voltar a modelar'}
    </Button>
  )

  // ── olhar o modelo: grade, ajustes, vista, enquadrar ─────────────────────────────────────
  const shell = slots !== undefined
  // Com a casca, as pílulas chapadas das telas-modelo (sem as variantes do `Button`, que
  // somariam anel e borda grossa ao "ligado"); sem ela, os botões de sempre.
  const gridButton = shell ? (
    <button
      type="button"
      className="sz-tool-pill sz-tool-pill--outline mld-toggle px-3 text-[0.8125rem]"
      aria-pressed={gridVisible}
      disabled={!view.viewport?.setGridVisible}
      onClick={() => setGridVisible((visible) => !visible)}
    >
      <Grid3x3 aria-hidden="true" />
      <span className={simple ? undefined : 'sr-only'}>{copy.showGrid}</span>
    </button>
  ) : (
    <Button
      variant="ghost"
      className="px-3 text-sm"
      aria-pressed={gridVisible}
      disabled={!view.viewport?.setGridVisible}
      onClick={() => setGridVisible((visible) => !visible)}
    >
      {copy.showGrid}
    </Button>
  )
  // No celular a barra do palco não cabe mais um botão: lá o Raio-X mora nos ajustes do palco.
  const narrowStage = useMediaQuery('(max-width: 639px)')
  const xrayButton = narrowStage ? null : shell ? (
    <button
      type="button"
      className="sz-tool-pill sz-tool-pill--outline mld-toggle px-3 text-[0.8125rem]"
      aria-pressed={xray}
      title={copy.xrayHint}
      disabled={!view.viewport?.setXray}
      onClick={() => setXray((on) => !on)}
    >
      <SquaresIntersect aria-hidden="true" />
      <span className={simple ? undefined : 'sr-only'}>{copy.xray}</span>
    </button>
  ) : (
    <Button
      variant="ghost"
      className="px-3 text-sm"
      aria-pressed={xray}
      title={copy.xrayHint}
      disabled={!view.viewport?.setXray}
      onClick={() => setXray((on) => !on)}
    >
      {copy.xray}
    </Button>
  )
  const frame = () => {
    skinPaint?.cancel()
    view.viewport?.frame(false)
    if (simple) view.viewport?.zoom?.(MONTAR_ZOOM)
  }
  const frameButton = shell ? (
    <button
      type="button"
      className="sz-tool-pill mld-pill-sun px-3 text-[0.8125rem]"
      disabled={!view.viewport}
      onClick={frame}
    >
      <Scan aria-hidden="true" />
      <span className="mld-float-label">Enquadrar</span>
    </button>
  ) : (
    <Button variant="ghost" className="px-3 text-sm" disabled={!view.viewport} onClick={frame}>
      {COPY.editor.model.views.selection}
    </Button>
  )
  const summaryClass = shell
    ? 'sz-tool-pill sz-tool-pill--outline list-none px-3 text-[0.8125rem] [&::-webkit-details-marker]:hidden'
    : 'flex min-h-11 cursor-pointer items-center rounded-xl px-3 font-bold text-mld-text text-sm hover:bg-mld-border/40'
  // Na barra de cima o menu DESCE; flutuando sobre o palco (o desenho antigo, no pé), ele SOBE.
  // `right` = o grupo da direita da barra, que só vai para a direita a partir de `sm`: abaixo
  // disso ele cai numa linha própria, colado à esquerda, e o menu ancorado à direita abria com
  // os rótulos fora da tela. Os ajustes ficam no fim da barra em todos os tamanhos: seu menu
  // se alinha pela borda direita para não ser recortado pelo palco junto ao inspetor.
  // `stage` = a vista flutuando no palco (o Animar): o palco recorta o que passa do pé dele, e
  // no celular em pé as sete vistas em fila passavam; em duas colunas elas cabem.
  const DROP_ALIGN = {
    right: 'left-0 sm:right-0 sm:left-auto',
    settings: 'right-0',
    stage: 'left-0 grid w-[min(18rem,calc(100vw-2rem))] grid-cols-2',
  } as const
  const dropClass = (align: keyof typeof DROP_ALIGN) =>
    shell
      ? `mld-drop top-full mt-2 ${DROP_ALIGN[align]}`
      : 'absolute right-0 bottom-full z-30 mb-1 flex w-56 flex-col gap-1 rounded-xl border border-mld-border bg-mld-surface p-2 shadow-lg'
  // Faísca (proposta visual de 11/12/2026, prancha F4): quatro vistas à vista, com nome, em vez do
  // menu. Mudar a vista não muda a peça, e o botão diz isso pelo nome do lugar de onde se olha.
  const faiscaViews = (
    <fieldset className="m-0 flex flex-wrap items-center gap-2 border-0 p-0">
      <legend className="sr-only">Olhar de outro lado</legend>
      {MONTAR_VIEWS.map((name) => (
        <Button
          key={name}
          variant={camera === name ? 'primary' : 'ghost'}
          className="min-h-12 px-4 text-base"
          aria-pressed={camera === name}
          disabled={!view.viewport}
          onClick={() => {
            skinPaint?.cancel()
            view.viewport?.setView(name)
            setCamera(name)
          }}
        >
          {COPY.editor.model.views[name]}
        </Button>
      ))}
    </fieldset>
  )
  const inlineViews = !simple && creatorBandLayout(presentation?.band)
  const cameraMenu = inlineViews ? (
    faiscaViews
  ) : (
    // As seis vistas atrás de UM botão: deitadas elas pediam 432px. O rótulo leva a vista ATUAL.
    <details className="relative">
      <summary className={summaryClass}>
        {shell && <Camera aria-hidden="true" className="size-4" />}
        <span className={shell ? 'mld-float-label' : undefined}>
          {SCENE_SHELL_COPY.camera(COPY.editor.model.views[camera])}
        </span>
        {shell && <ChevronDown aria-hidden="true" className="size-4" />}
      </summary>
      {/* Flutuando no palco (o Animar) o grupo fica à ESQUERDA: o menu abre para a direita. */}
      <SceneStageDropdown
        className={dropClass(shell && slots.view === undefined ? 'stage' : 'right')}
      >
        {mode === 'paint' && (
          <Button
            variant="ghost"
            className="justify-start px-3 text-sm"
            aria-pressed={look}
            onClick={() => {
              cancelPaint()
              setLook(true)
            }}
          >
            Girar modelo
          </Button>
        )}
        <Button variant="ghost" className="text-sm" onClick={() => view.viewport?.frame(true)}>
          Enquadrar só a escolhida
        </Button>
        {(simple ? MONTAR_VIEWS : CAMERA_VIEWS).map((name) => (
          <Button
            key={name}
            variant="ghost"
            className="justify-start px-3 text-sm"
            aria-pressed={camera === name}
            disabled={!view.viewport}
            onClick={() => {
              skinPaint?.cancel()
              view.viewport?.setView(name)
              if (simple) view.viewport?.zoom?.(MONTAR_ZOOM)
              setCamera(name)
            }}
          >
            {COPY.editor.model.views[name]}
          </Button>
        ))}
        {viewExtras}
      </SceneStageDropdown>
    </details>
  )
  const hints = useCanvasHints(mode)
  const compactView = simple && slots?.view !== undefined && slots.toggles !== undefined
  const zoomControls = (
    <div className="mld-zoom">
      <button
        type="button"
        aria-label="Aproximar"
        title="Aproximar"
        disabled={!view.viewport?.zoom}
        onClick={() => view.viewport?.zoom?.(1.2)}
      >
        <Plus aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Afastar"
        title="Afastar"
        disabled={!view.viewport?.zoom}
        onClick={() => view.viewport?.zoom?.(1 / 1.2)}
      >
        <Minus aria-hidden="true" />
      </button>
    </div>
  )
  const settingsMenu = (
    // Apoios e passo do movimento: pouco usados, e o passo é o mais abstrato daqui.
    <details className="relative">
      <summary className={summaryClass}>
        {shell && <SlidersHorizontal aria-hidden="true" className="size-4" />}
        <span className={shell ? 'sr-only' : undefined}>{SCENE_SHELL_COPY.stageSettings}</span>
        {shell && <ChevronDown aria-hidden="true" className="size-4" />}
      </summary>
      <SceneStageDropdown className={dropClass('settings')}>
        {compactView && (
          <>
            {gridButton}
            {xrayButton}
          </>
        )}
        {mode === 'paint' && onPaintGridChange && (
          <>
            <Button
              variant="ghost"
              className="justify-start px-3 text-sm"
              aria-pressed={paintGuides?.grid ?? false}
              onClick={() => onPaintGridChange(!paintGuides?.grid)}
            >
              Mostrar quadradinhos
            </Button>
            {onOrganizePaintMap && (
              <Button
                variant="ghost"
                className="justify-start px-3 text-sm"
                disabled={!canOrganizePaintMap}
                onClick={() => setOrganizePaintOpen(true)}
              >
                Organizar mapa…
              </Button>
            )}
          </>
        )}
        {hints.hidden && (
          <>
            <Button className="text-sm" onClick={hints.restore}>
              Mostrar dicas do palco
            </Button>
            {hints.unavailable && (
              <p role="status" className="text-xs">
                A dica ficou oculta só nesta sessão; o navegador não permitiu guardar a preferência.
              </p>
            )}
          </>
        )}
        {(can('model.precise') || pivotAvailable) && mode !== 'paint' && (
          <label
            className={
              // O selo do referencial do Arquiteto (proposta visual de 11/12/2026, prancha F4).
              presentation?.band === 'arquiteto'
                ? 'flex min-h-11 items-center gap-2 rounded-full border border-mld-border bg-mld-bg px-3 font-bold text-sm'
                : 'flex min-h-11 items-center gap-2 px-1 text-sm'
            }
          >
            <span>
              {presentation?.band === 'arquiteto' ? 'Referencial' : 'Eixos de Mover e Girar'}
            </span>
            <select
              aria-label="Eixos de Mover e Girar"
              name="molda-transform-space"
              value={preciseSpace}
              disabled={!view.viewport?.setTransformSpace}
              onChange={(event) => {
                const space =
                  event.target.value === 'pivot'
                    ? 'pivot'
                    : event.target.value === 'local'
                      ? 'local'
                      : 'world'
                if (mode === 'animation') setAnimationTransformSpace(space)
                else setTransformSpace(space)
              }}
              className="min-h-11 rounded-lg border border-mld-border bg-mld-bg px-2"
            >
              <option value="world">Mundo</option>
              <option value="local">Locais da peça</option>
              {pivotAvailable && <option value="pivot">Da face escolhida</option>}
            </select>
          </label>
        )}
        {narrowStage && (
          <Button
            variant="ghost"
            className="justify-start px-3 text-sm"
            aria-pressed={xray}
            title={copy.xrayHint}
            disabled={!view.viewport?.setXray}
            onClick={() => setXray((on) => !on)}
          >
            {copy.xray}
          </Button>
        )}
        {mode !== 'paint' && !paintTarget && !componentSelection && (
          <Button
            variant="ghost"
            className="justify-start px-3 text-sm"
            disabled={!view.viewport}
            aria-pressed={supportGuides}
            onClick={() => setSupportGuideOverride(!supportGuides)}
          >
            {copy.supportGuides}
          </Button>
        )}
        <label className="flex min-h-11 items-center gap-2 px-1 text-sm">
          <span>{copy.movementStepChoice}</span>
          <select
            name="molda-movement-step"
            value={movementStep}
            onChange={(event) => setMovementStep(readSceneMeasurementStep(event.target.value))}
            className="min-h-11 rounded-lg border border-mld-border bg-mld-bg px-2"
          >
            {SCENE_MEASUREMENT_STEPS.map((step) => (
              <option key={step} value={step}>
                {copy.movementSteps[step].label} ({step.toLocaleString('pt-BR')})
              </option>
            ))}
          </select>
        </label>
        <p className="px-1 text-xs text-mld-muted">{copy.movementSteps[movementStep].hint}</p>
      </SceneStageDropdown>
    </details>
  )
  // Sem slots (o desenho antigo e o teste que monta o palco sozinho): a faixa no pé do palco.
  const legacyViewBar = (
    <section
      className="absolute right-3 bottom-3 z-20 flex max-w-[calc(100%-12rem)] flex-wrap items-center justify-end gap-1 rounded-xl border border-mld-border bg-mld-surface/95 p-1.5 shadow-sm"
      aria-label={COPY.editor.model.viewControls}
    >
      {gridButton}
      {xrayButton}
      {frameButton}
      {cameraMenu}
      {settingsMenu}
    </section>
  )
  // Com slots, o que a casca não pediu (a aba Animar) vira uma barra no alto do palco.
  const floatingView = shell && (slots.toggles === undefined || slots.view === undefined) && (
    <section
      aria-label={COPY.editor.model.viewControls}
      className="pointer-events-auto flex max-w-full flex-wrap items-center gap-1.5"
    >
      {slots.view === undefined && (
        <>
          {cameraMenu}
          {frameButton}
        </>
      )}
      {slots.toggles === undefined && (
        <>
          {gridButton}
          {xrayButton}
          {settingsMenu}
        </>
      )}
    </section>
  )

  // "Olhar" é um estado que dura: pílula com o olho, tingida enquanto ligado.
  const lookButton = (
    <button
      type="button"
      className="sz-tool-pill sz-tool-pill--outline mld-look px-3 text-[0.8125rem]"
      aria-pressed={look}
      title={look ? SCENE_SHELL_COPY.looking : undefined}
      onClick={() => {
        cancelPaint()
        setLook(!look)
      }}
    >
      <ScanEye aria-hidden="true" />
      <span className="mld-float-label">Olhar</span>
    </button>
  )
  const dismissibleHint =
    tool !== 'pivot' &&
    tool !== 'cut' &&
    tool !== 'knife' &&
    !pendingPose &&
    !reviewingSet &&
    !assisting &&
    !look &&
    !hintControls &&
    !componentSelection &&
    !skinPaintSettings
  const hintCard =
    detailPanel || (dismissibleHint && hints.hidden) ? null : (
      <div
        data-dismissible={dismissibleHint}
        className="mld-stage-card pointer-events-auto flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2"
      >
        {mode === 'paint' && !paintTarget && paintScope?.mode !== 'all' && (
          // Região viva: o recado muda com o toque, e quem usa leitor de tela precisa ouvir.
          <p role="status" className="flex items-center gap-2 text-sm font-bold">
            <Lightbulb aria-hidden="true" className="mld-hint-bulb" />
            {SCENE_PAINT_COPY.choosePiece}
          </p>
        )}
        {paintModes}
        {(paintTarget || (mode === 'paint' && paintScope?.mode === 'all')) && (
          // A faixa da dica é dela (não cobre o palco), então ela aparece também no celular.
          <p className="flex items-center gap-2 text-[0.8125rem] font-semibold text-mld-text">
            <Lightbulb aria-hidden="true" className="mld-hint-bulb" />
            {!!document.animations?.length && 'Editando a forma inicial. '}
            {look ? copy.paintLookHint : SCENE_PAINT_COPY.modelHint}
          </p>
        )}
        {/* A casca que não preparou lugar para as ferramentas recebe-as aqui, no palco. */}
        {showTools && shell && slots.tools === undefined && tools.map(toolButton)}
        {showTools && !look && (
          <p className="flex items-center gap-2 text-sm font-semibold text-mld-text">
            {simple ? (
              <img
                className="mld-zappy"
                src="/zappy/speaking.webp"
                alt=""
                width={56}
                height={56}
                onError={(event) => {
                  event.currentTarget.hidden = true
                }}
              />
            ) : (
              <Lightbulb aria-hidden="true" className="mld-hint-bulb" />
            )}
            <span role={mode === 'animation' && pendingPose ? 'status' : undefined}>
              {mode === 'model' &&
                tool !== 'pivot' &&
                !guideInput?.rig &&
                !!document.animations?.length &&
                'Editando a forma inicial. '}
              {mode === 'animation' && pendingPose ? copy.animationPosePending : hint}
            </span>
          </p>
        )}
        {throughBox}
        {hintControls}
        {dismissibleHint && (
          <button
            type="button"
            className="mld-dismiss-hint"
            aria-label="Fechar dica do palco"
            onClick={hints.dismiss}
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
    )

  const stageCards = (
    <>
      {componentSelection &&
        document.skins?.some((skin) => skin.nodeId === componentSelection.nodeId) && (
          <p
            role="status"
            className="pointer-events-auto rounded-xl border border-mld-border bg-mld-surface/95 p-3 text-sm text-mld-muted shadow-sm"
          >
            {copy.skinBaseHint}
          </p>
        )}
      {weightSkin && mode === 'model' && !paintTarget && (
        <SceneSkinWeightMapControls
          skin={weightSkin}
          nodes={document.nodes}
          jointId={weightTarget?.jointId ?? null}
          painting={brushMode !== 'off'}
          onChange={(jointId) => {
            cancelPaint()
            setWeightFocus(
              jointId ? { documentId: document.id, nodeId: weightSkin.nodeId, jointId } : null,
            )
          }}
        />
      )}
      {weightTarget && skinPaint && !facePreviewOpen && (
        <SceneSkinPaintControls
          session={skinPaint}
          mode={brushMode}
          radius={brushRadius}
          strength={brushStrength}
          enabled={!!view.viewport && !view.error && !view.lost}
          onMode={(mode) => {
            cancelPaint()
            setTool('select')
            setBrushMode(mode)
          }}
          onRadius={(radius) => {
            cancelPaint()
            setBrushRadius(radius)
          }}
          onStrength={(strength) => {
            cancelPaint()
            setBrushStrength(strength)
          }}
        />
      )}
    </>
  )

  const poseCard = !shell && mode === 'animation' && animationPose && (
    <SceneAnimationPoseControls gesture={animationPose} enabled={canAnimate} />
  )

  return (
    <section
      aria-label={componentSelection ? copy.componentViewport : copy.viewport}
      className="mld-stage-surface relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-mld-bg"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return
        // O Esc de um diálogo aberto por cima do palco (a "Imagem de apoio") é do diálogo, e o de
        // um campo (o "Passo do movimento") é do campo: soltar a peça atrás deles é surpresa.
        if (isMoldaDialogOpen() || isTypingTarget(event.target)) return
        if (look) {
          cancelPaint()
          setLook(false)
          event.preventDefault()
          return
        }
        let handled = false
        if (mode === 'animation') {
          animation?.pause()
          animationPose?.interrupt()
          handled = true
        }
        cancelPaint()
        if (brushMode !== 'off') setBrushMode('off')
        else if (mode === 'paint' || paintTarget) onEndPaint?.()
        else if (componentSelection) onEndFaces?.()
        else if (!handled) return
        event.preventDefault()
      }}
    >
      {/* Sem o lugar pedido, o `inline` não desenha nada: o grupo sai no palco, mais abaixo. */}
      {showTools &&
        place(
          slots?.tools,
          <>
            {mainTools.map(toolTile)}
            {presentation && availableMainTools.some((name) => !isPrimary(name)) && (
              <Button
                size="compact"
                variant="ghost"
                aria-expanded={expandedTools}
                onClick={() => setExpansion(!expandedTools)}
              >
                {expandedTools ? 'Recolher ferramentas' : 'Mais ferramentas'}
              </Button>
            )}
          </>,
          () => null,
        )}
      {showTools &&
        areaTools.length > 0 &&
        place(slots?.areaTools, areaTools.map(toolTile), () => null)}
      {place(
        slots?.toggles,
        <>
          {slots?.view === undefined && gridButton}
          {slots?.view === undefined && xrayButton}
          {settingsMenu}
        </>,
        () => null,
      )}
      {place(
        slots?.view,
        <>
          {mode !== 'paint' && lookButton}
          {cameraMenu}
          {slots?.view !== undefined && !compactView && gridButton}
          {slots?.view !== undefined && !compactView && xrayButton}
          {frameButton}
          {compactView && zoomControls}
        </>,
        () => null,
      )}
      {/*
       * No pé do palco a dica é a pílula ESCURA (a âncora navy da casa): o tema escuro vale só
       * dentro dela, e os botões que moram ali (o "Voltar a pintar") herdam a tinta clara.
       */}
      {slots?.context !== undefined &&
        place(
          slots.context,
          <div data-molda-theme={simple ? undefined : 'dark'} className="contents">
            {hintCard}
          </div>,
          () => null,
        )}
      {shell ? (
        <>
          {/*
           * A COLUNA da esquerda do palco, de cima a baixo: a vista (no Animar), a dica do momento
           * e os cartões que aparecem por um tempo (forma-base, forças dos ossos) em cima; a pose
           * embaixo. O canto de cima à direita é do gatilho "Peças e cores" e o pé da direita, da
           * ajuda. É UMA coluna de propósito: no celular em pé, com a pilha e a pose em caixas
           * separadas, a pose cobria o "Mais ajustes do palco". Quem cede no aperto é a parte que
           * rola (a dica e os cartões); a vista flutuante fica FORA dela, porque um contêiner de
           * rolagem recorta o menu que abre da vista.
           */}
          <div className="pointer-events-none absolute top-3 bottom-3 left-3 z-20 flex max-w-[calc(100%-4.25rem)] flex-col items-start justify-between gap-2 md:max-w-[calc(100%-13.5rem)]">
            <div className="flex min-h-0 max-w-full flex-col items-start gap-2">
              {floatingView}
              <div className="flex min-h-0 max-w-full flex-col items-start gap-2 overflow-y-auto">
                {slots.context === undefined && hintCard}
                {stageCards}
              </div>
            </div>
            {poseCard && (
              <div className="flex max-h-[60%] max-w-full shrink-0 flex-col items-start overflow-y-auto">
                {poseCard}
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          {/*
           * Uma PILHA flutuante no canto do palco: as ferramentas e, abaixo delas, as faixas do
           * momento (gravar pose, forma-base, forças dos ossos). Antes as faixas ficavam no fluxo,
           * no alto do palco, e as ferramentas flutuantes as cobriam: "Gravar pose ajustada" não
           * recebia clique. A pilha deixa passar o toque onde não há cartão.
           */}
          <div className="pointer-events-none absolute top-3 left-3 z-20 flex max-h-[calc(100%-1.5rem)] max-w-[calc(100%-10rem)] flex-col items-start gap-1 overflow-y-auto lg:max-w-[calc(100%-1.5rem)]">
            <div className="pointer-events-auto flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-mld-border bg-mld-surface/95 p-1.5 shadow-sm">
              {mode === 'paint' && !paintTarget && (
                <p role="status" className="text-sm font-bold">
                  {SCENE_PAINT_COPY.choosePiece}
                </p>
              )}
              {paintModes}
              {paintTarget && (
                <p className="hidden text-xs text-mld-muted md:block">
                  {look ? copy.paintLookHint : SCENE_PAINT_COPY.modelHint}
                </p>
              )}
              {showTools && tools.map(toolButton)}
              {showTools && <span className="text-mld-muted text-xs">{hint}</span>}
              {throughBox}
            </div>
            {stageCards}
            {poseCard}
          </div>
          {legacyViewBar}
        </>
      )}
      {supportGuides && mode !== 'paint' && !paintTarget && !componentSelection && (
        <p role="status" className="border-b border-mld-border px-3 py-2 text-sm text-mld-muted">
          {copy.supportGuidesHint}
        </p>
      )}
      <div className="relative flex min-h-0 flex-1">
        {detailPanel}
        {!compactView && zoomControls}
        {/* O palco continua 3D durante a pintura; a legenda compartilha as cores das alças. */}
        {shell && !simple && (
          <p aria-hidden="true" className="mld-axis-legend">
            <span className="mld-axis-item">
              <span className="mld-axis" data-axis="x">
                X
              </span>
              {SCENE_SHELL_COPY.axes[0]}
            </span>
            <span className="mld-axis-item">
              <span className="mld-axis" data-axis="y">
                Y
              </span>
              {SCENE_SHELL_COPY.axes[1]}
            </span>
            <span className="mld-axis-item">
              <span className="mld-axis" data-axis="z">
                Z
              </span>
              {SCENE_SHELL_COPY.axes[2]}
            </span>
          </p>
        )}
        <ReferenceImageGuide
          view={camera}
          disabled={!view.viewport || !!view.error || view.lost}
          available={can('model.reference')}
          // O canto de cima é das ferramentas flutuantes (no desenho antigo) e da dica (na casca).
          triggerPlacement={shell ? 'left-3 bottom-3' : 'bottom-16 left-3'}
          compactTrigger={shell}
        >
          <canvas
            ref={view.canvas}
            data-mld-montar={simple || undefined}
            aria-label={componentSelection ? copy.componentViewport : copy.viewport}
            tabIndex={0}
            className="absolute inset-0 size-full touch-none"
          />
          {view.area.length > 1 && (
            <svg
              aria-hidden="true"
              viewBox="0 0 1 1"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 size-full overflow-visible"
            >
              <path
                d={`M ${view.area.map((point) => point.join(' ')).join(' L ')} Z`}
                fillRule="evenodd"
                vectorEffect="non-scaling-stroke"
                strokeWidth={2}
                className="fill-mld-accent/15 stroke-mld-accent"
              />
            </svg>
          )}
          {!view.viewport && !view.error && (
            <p role="status" className="absolute inset-x-3 top-4 text-center text-mld-muted">
              {copy.loading3d}
            </p>
          )}
          {(view.error || view.lost) && (
            <Sem3D inicial={!!view.error && !view.viewport && !view.lost}>
              <div
                role="alert"
                className="absolute inset-x-3 top-3 z-30 rounded-xl border border-mld-border bg-mld-surface p-4 text-sm text-mld-text"
              >
                <p>{view.error ?? copy.lost3d}</p>
                {view.error && (
                  <Button className="mt-3 text-sm" onClick={onRetry}>
                    {copy.retry3d}
                  </Button>
                )}
              </div>
            </Sem3D>
          )}
          {view.issueCount > 0 && (
            <p
              role="status"
              className={
                shell
                  ? 'mld-stage-card absolute right-17 bottom-3 left-3 z-10 p-3 text-sm text-mld-warn md:right-auto md:max-w-md'
                  : 'absolute inset-x-3 bottom-3 rounded-xl bg-mld-surface p-3 text-sm text-mld-warn'
              }
            >
              {copy.drawIssues(view.issueCount)}
            </p>
          )}
          {!shell && (
            <SceneFirstSteps
              key={document.id}
              side={shell ? 'right' : 'left'}
              compact={shell}
              context={
                mode === 'animation'
                  ? 'animation'
                  : mode === 'paint' || paintTarget
                    ? 'paint'
                    : weightTarget
                      ? 'skin'
                      : 'model'
              }
            />
          )}
        </ReferenceImageGuide>
      </div>
      <Dialog
        open={organizePaintOpen}
        title="Organizar mapa"
        onClose={() => setOrganizePaintOpen(false)}
      >
        <p className="text-sm text-mld-muted">{SCENE_PAINT_COPY.simpleUvHint}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            onClick={() => {
              setOrganizePaintOpen(false)
              onOrganizePaintMap?.()
            }}
          >
            Organizar mapa
          </Button>
          <Button variant="ghost" onClick={() => setOrganizePaintOpen(false)}>
            Cancelar
          </Button>
        </div>
      </Dialog>
    </section>
  )
}

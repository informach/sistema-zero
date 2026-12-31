import { FaceLayer } from '../FaceLayer'
/**
 * PALCO do editor vetorial: o `<svg>` com os shapes REAIS (hit-testing do
 * browser de graça), a máquina de gestos (desenhar/mover/redimensionar/girar/
 * reshape/pan) e o diálogo do texto.
 *
 * Gestos: mover/redimensionar/girar pintam via `replace` e fecham com
 * `commitGesture` (1 entrada de undo por gesto); criar forma commita no up.
 * Todo gesto guarda o `pointerId` (multi-touch não corrompe).
 *
 * O palco tem dimensão DEFINIDA (width/height = documento × zoom, como o
 * canvas do pixel) — sem isso o wrapper shrink-to-fit colapsa o SVG a zero e
 * "a área de desenho não aparece".
 */

import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { usePecasDoKids } from '@sistemazero/ui/kids'
import type { JSX, PointerEvent, KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { colorNameFor } from '../../../core/colorName'
import { COPY } from '../../../core/copy'
import { isInteractiveControlTarget } from '../../../core/dom'
import { safeSetPointerCapture } from '../../../core/pointer'
import { PINTA_LIMITS, type PintaAsset } from '../../../core/project'
import {
  type Bounds,
  boundsCenter,
  boundsOverlap,
  boundsUnion,
  rotatePoint,
  rotateShapesAround,
  rotationPivotOf,
  scaleShape,
  selectionRotationPivot,
  setRotationPivotPreservingAppearance,
  shapeBounds,
  translateShape,
} from '../../../vector/geometry'
import {
  type GradientHandle,
  gradientDocumentPointForShape,
  gradientGeometry,
  gradientPointForShape,
  moveGradientHandle,
} from '../../../vector/gradient'
import { gridSpacingFor, snapPoint, snapValue } from '../../../vector/grid'
import { clampGuidePos, type GuideAxis, type StageGuide } from '../../../vector/guides'
import { hitMovableShapeAt, isClosedShape, shapeHitAt } from '../../../vector/hitTest'
import {
  clearImageSampleCache,
  type ImageSample,
  primeImageSources,
  sampleImageColorAt,
} from '../../../vector/imageSampler'
import {
  clipPathId,
  maskedShapeBounds,
  maskSourceIds,
  resolveMaskScene,
  selectionHasLockedMaskMember,
} from '../../../vector/mask'
import {
  isVectorGradient,
  MAX_TEXT_CHARS,
  normalizeTextContent,
  type Vec2,
  type VectorShape,
} from '../../../vector/model'
import {
  type EditablePath,
  isSmoothNode,
  moveNodes,
  nearestOnPath,
  setHandle,
} from '../../../vector/pathNodes'
import { hitShapeAt, pickColorAt } from '../../../vector/pickColor'
import {
  makeEllipse,
  makeLine,
  makePath,
  makePolygon,
  makePolygonFromPoints,
  makeRect,
  makeStar,
  makeText,
} from '../../../vector/shapes'
import { smoothStrokeToPathCapped } from '../../../vector/smoothing'
import { GradientDefs, SceneDefs, ShapeElement } from '../../../vector/VectorFrameSvg'
import { usePintaApp } from '../../appContext'
import { Button, ToolButton } from '../../ui/Button'
import { Dialog } from '../../ui/Dialog'
import {
  AlignHorizontalDistributeCenter,
  AlignVerticalDistributeCenter,
  CircleDot,
  Copy,
  FlipHorizontal2,
  FlipVertical2,
  Group,
  SquareDashed,
  SquarePen,
  SquaresUnite,
  Trash2,
  Ungroup,
  Unlink2,
  X,
} from '../../ui/icons'
import { useToast } from '../../ui/Toast'
import { useEditorStores, useSession } from '../editorContext'
import { addPointerDragListeners } from '../pointerDrag'
import { StageRulers } from '../StageRulers'
import { stageCursor } from '../stageCursor'
import { isPintaModalOpen } from '../useActionShortcuts'
import { useFolhaInteira } from '../useFolhaInteira'
import { useMediaQuery } from '../useMediaQuery'
import { useWheelZoom } from '../useWheelZoom'
import { useVectorEditor } from './VectorEditorScope'
import { VectorGradientDialog } from './VectorGradientDialog'
import { VectorNodeActions } from './VectorNodeActions'
import { type VectorPaper, VectorPaperPicker, vectorPaperClass } from './VectorPaperPicker'
import {
  mergeNodeSelection,
  type NodeFrame,
  nodeFrameOf,
  nodesInBox,
  toLocalPoint,
} from './vectorNodeGestures'
import {
  constrainPoint,
  expandToSelectionUnits,
  type ResizeHandleId,
  resizeFactors,
} from './vectorTools'

// Todo gesto guarda o pointerId: pointer capture é POR ponteiro, então um
// segundo dedo/palma no palco dispararia move/up do gesto do primeiro dedo.
type Gesture =
  // Desenhar guarda o ponto de TELA do começo e do último movimento (a régua de
  // "toque × arrasto" é em px de tela) e a PRÓPRIA prévia: o `endGesture` não pode
  // ler o estado React, que num gesto rápido ainda é o do `pointerdown`.
  | {
      kind: 'draw'
      pointerId: number
      start: Vec2
      points: Vec2[]
      startClient: Vec2
      lastClient: Vec2
      shape: VectorShape | null
    }
  // Laço de seleção (arrasto no fundo com a ferramenta Selecionar).
  | { kind: 'marquee'; pointerId: number; start: Vec2; additive: boolean }
  // Mover guarda o PONTO inicial + os shapes da BASE: cada move aplica o delta
  // TOTAL (com snap opcional) sobre a base — sem deriva acumulada e com os
  // offsets internos da seleção preservados.
  // ⚠️ Mover/redimensionar/girar medem o delta em coordenadas de TELA
  // (`startClient` + `docPerPx`), não relendo o retângulo do palco a cada move:
  // ele muda no meio do gesto (a faixa da seleção nasce logo depois do clique) e a
  // releitura injetava um delta falso: a forma "teleportava" (ver `gesturePoint`).
  | {
      kind: 'move'
      pointerId: number
      start: Vec2
      startClient: Vec2
      docPerPx: number
      base: PintaAsset
      baseShapes: VectorShape[]
      ids: string[]
    }
  // Redimensionar vale para 1 OU várias formas: todas escalam em torno da
  // MESMA âncora (o canto oposto da caixa da seleção).
  | {
      kind: 'resize'
      pointerId: number
      handle: ResizeHandleId
      anchor: Vec2
      start: Vec2
      startClient: Vec2
      docPerPx: number
      base: PintaAsset
      baseShapes: VectorShape[]
    }
  | {
      kind: 'pivot'
      pointerId: number
      start: Vec2
      startClient: Vec2
      docPerPx: number
      base: PintaAsset
      baseShapes: VectorShape[]
    }
  // Girar vale para 1 OU várias formas: todas orbitam o MESMO pivô (o centro da
  // caixa da seleção) e somam o mesmo ângulo. O `baseRotation` de cada uma
  // viaja dentro do próprio shape da base, como no `resize`.
  | {
      kind: 'rotate'
      pointerId: number
      center: Vec2
      startAngle: number
      start: Vec2
      startClient: Vec2
      docPerPx: number
      base: PintaAsset
      baseShapes: VectorShape[]
    }
  | {
      kind: 'gradient'
      pointerId: number
      shapeId: string
      handle: GradientHandle
      start: Vec2
      startClient: Vec2
      docPerPx: number
      base: PintaAsset
      baseShapes: VectorShape[]
    }
  // Arrastar NOS: guarda o caminho da BASE e os indices escolhidos, e cada move
  // aplica o delta TOTAL sobre essa base (mesma regra do mover forma).
  | {
      kind: 'nodeMove'
      pointerId: number
      shapeId: string
      indices: number[]
      basePath: EditablePath
      frame: NodeFrame
      start: Vec2
      base: PintaAsset
    }
  // Laco de nos: o irmao do marquee de formas, dentro do modo de pontos.
  | { kind: 'nodeMarquee'; pointerId: number; start: Vec2; additive: boolean }
  // Arrastar uma ALCA. `mirror` congela no down se o no era suave: e o que faz
  // a outra alca acompanhar (ou nao, num no de canto) durante o arrasto inteiro.
  | {
      kind: 'handleMove'
      pointerId: number
      nodeIndex: number
      which: 'in' | 'out'
      mirror: boolean
      basePath: EditablePath
      frame: NodeFrame
      base: PintaAsset
    }
  | { kind: 'pan'; pointerId: number; startClient: Vec2; startScroll: Vec2 }
  // A Borracha da Faísca: passar o dedo apaga cada forma tocada no caminho. As formas saem sem
  // desfazer a cada passo e o solto fecha UMA entrada de desfazer sobre a `base`.
  | { kind: 'erase'; pointerId: number; base: PintaAsset }
  // Mover uma GUIA (só com a Selecionar): posição de partida + delta em px de TELA, como
  // mover forma. Sem undo: guia não é edição do desenho (vive na sessão).
  | {
      kind: 'guideMove'
      pointerId: number
      id: string
      axis: GuideAxis
      start: number
      startClient: Vec2
      docPerPx: number
      lastClient: Vec2
    }

/**
 * O que o movimento do palco lê de um pointer event. É um objeto simples de
 * propósito: o `onPointerMove` do React (sintético) e o `pointermove` NATIVO do
 * `document` (a rede sem capture, ver `beginGesture`) servem os dois.
 */
interface StagePointer {
  clientX: number
  clientY: number
  pointerId: number
  shiftKey: boolean
  altKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  /** `mouse`, `touch` ou `pen` (o ímã de 45° do Construtor só vale com o mouse). */
  pointerType?: string
}

type StagePointerEnd = { pointerId: number; type?: undefined } | (StagePointer & { type: string })

/** Um laço mais fino que isto, em px de TELA, é toque parado (limpa), não laço. */
const MARQUEE_MIN_SCREEN_PX = 3

/**
 * Desenhar uma FORMA (retângulo, elipse, linha, polígono, estrela) só vale depois de a mão
 * andar isto, em px de TELA, entre o `pointerdown` e o último movimento. É a MESMA régua do
 * laço, e é a única que serve a todas as formas: a caixa da forma não serve (uma linha
 * horizontal tem altura 0; o polígono nasce com raio 1 até parado). Antes o corte era de 2
 * unidades do DOCUMENTO nas duas dimensões, ou seja 16 px de tela em zoom 8 e 32 em zoom
 * 16: a criança arrastava uma linha pequena, via o rastro e nada nascia.
 */
const DRAW_MIN_SCREEN_PX = MARQUEE_MIN_SCREEN_PX

/**
 * Com uma ferramenta de FORMA ativa, as alças de redimensionar/girar só aparecem quando a
 * forma recém-desenhada mede pelo menos isto em px de TELA nos dois eixos. Abaixo disso as
 * oito alças de 14 px cobrem a forma inteira e mais 7 px para cada lado, e o `pointerdown`
 * da PRÓXIMA linha pequena caía numa alça (que pára a propagação) e virava um
 * redimensionamento em vez de um desenho. Com a Selecionar nada muda.
 */
const HANDLE_MIN_SCREEN_PX = 40

/**
 * Distância mínima, em px de TELA, entre o nó e a alça para a alça aparecer.
 * Abaixo disso os dois círculos se sobrepõem e um rouba o toque do outro.
 */
const MIN_HANDLE_GAP = 24

/** Pontos do pincel mais próximos que isso (em unidades do documento) são descartados. */
const BRUSH_MIN_POINT_DISTANCE = 0.35

/** Ferramentas de FORMA: a forma recém-desenhada fica com as alças (ajuste na hora). */
const SHAPE_TOOLS: ReadonlySet<string> = new Set(['rect', 'ellipse', 'line', 'polygon', 'star'])

/** Largura do alvo do toque de uma guia, em px de TELA (o traço visível tem 1 px). */
const GUIDE_HIT_SCREEN_PX = 16

const HANDLES: Array<{ id: ResizeHandleId; fx: number; fy: number }> = [
  { id: 'nw', fx: 0, fy: 0 },
  { id: 'n', fx: 0.5, fy: 0 },
  { id: 'ne', fx: 1, fy: 0 },
  { id: 'e', fx: 1, fy: 0.5 },
  { id: 'se', fx: 1, fy: 1 },
  { id: 's', fx: 0.5, fy: 1 },
  { id: 'sw', fx: 0, fy: 1 },
  { id: 'w', fx: 0, fy: 0.5 },
]

export function VectorStage({
  layout = 'default',
  behind = null,
  overlay = null,
  rotationSnap = 0,
  baldePinta = 'fundo',
  onlyGroup = null,
}: {
  /**
   * `faisca` (16/12/2026, o editor da Faísca e, desde 17/12, o do Explorador): sem réguas, sem a
   * escolha do fundo (a folha é sempre branca), sem a barra flutuante da seleção (a carta do
   * Mexer é quem muda) e o desenho sempre inteiro à vista, ao abrir e quando a tela muda de
   * tamanho.
   */
  layout?: 'default' | 'faisca'
  /**
   * O Construtor (17/12/2026): o que fica ATRÁS do desenho, só de vista (o "Ver no cenário"), em
   * unidades do desenho. Nunca entra no documento nem nas exportações e não recebe o ponteiro.
   */
  behind?: ReactNode
  /** O Construtor: o que fica NA FRENTE, só de vista (o original tracejado, o personagem). */
  overlay?: ReactNode
  /**
   * O Construtor: a alça de girar para a cada `rotationSnap` graus, só com o MOUSE (o dedo e a
   * caneta seguem livres). `0` = livre (as outras faixas).
   */
  rotationSnap?: number
  /** O Construtor: o Balde pinta o fundo da forma (o de sempre) ou o contorno dela. */
  baldePinta?: 'fundo' | 'contorno'
  /** O Construtor: a Borracha e o Balde só alcançam as formas deste grupo (a camada escolhida). */
  onlyGroup?: string | null
} = {}): JSX.Element {
  const faiscaLayout = layout === 'faisca'
  const [paperChoice, setPaper] = useState<VectorPaper>('transparent')
  const paper: VectorPaper = faiscaLayout ? 'white' : paperChoice
  const { editor, session } = useEditorStores()
  const { showToast } = useToast()
  const {
    doc,
    onionShapes,
    tool,
    setTool,
    style,
    selectedIds,
    setSelectedIds,
    selected,
    single,
    nodeTarget,
    nodePath,
    selectedNodes,
    setSelectedNodes,
    applyNodeEdit,
    insertNodeOnSegment,
    polygonSides,
    starTips,
    rectRadius,
    rectCorners,
    textAlign,
    fontFamily,
    svgRef,
    stageRef,
    currentShapes,
    commitShapes,
    rememberColor,
    adoptStyle,
    adoptChannelColor,
    activeChannel,
    colorPick,
    endColorPick,
    cancelColorPick,
    duplicateSelected,
    removeSelected,
    flipSelected,
    groupSelected,
    ungroupSelected,
    pathfinderSelected,
    canDistributeSelected,
    distributeSelected,
    gradientAdjustShapeId,
    endGradientAdjust,
    maskEditId,
    createMaskSelected,
    beginMaskEdit,
    endMaskEdit,
    releaseMaskSelected,
    centerSelectionPivot,
    zoomToFit,
  } = useVectorEditor()
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  const zoom = useSession((state) => state.zoom)
  const showGrid = useSession((state) => state.showGrid)
  const showRulers = useSession((state) => state.showRulers)
  // Na Faísca o palco não mostra réguas (proposta visual de 11/12/2026): números de posição
  // não são do repertório da faixa. Elas continuam valendo nas outras faixas.
  const band = useCreatorPresentation()?.band
  const faisca = band === 'faisca' || faiscaLayout
  const interior = !faiscaLayout ? 'ignore' : band === 'faisca' ? 'topmost' : 'fallback'
  const guides = useSession((state) => state.guides)
  const showGuides = useSession((state) => state.showGuides)
  const guidesLocked = useSession((state) => state.guidesLocked)
  // A guia "fantasma" enquanto a criança a puxa da régua (some ao soltar).
  const [ghostGuide, setGhostGuide] = useState<{ axis: GuideAxis; pos: number } | null>(null)
  // Mesmo corte do EditorScreen: no desktop a faixa da seleção substitui a
  // barra flutuante.
  const wide = useMediaQuery('(min-width: 768px)')
  const [preview, setPreview] = useState<VectorShape | null>(null)
  // Leitor de tela: o que o ultimo toque do conta-gotas pegou (o rotulo do
  // quadradinho muda, mas ninguem esta focando nele).
  const [pickAnnounce, setPickAnnounce] = useState('')
  const [marquee, setMarquee] = useState<Bounds | null>(null)
  // Diálogo do texto: criar num ponto OU reeditar um shape existente.
  const [textDialog, setTextDialog] = useState<
    { mode: 'new'; at: Vec2 } | { mode: 'edit'; shapeId: string } | null
  >(null)
  const [textValue, setTextValue] = useState('')
  // Pontos pendentes da CANETA + o cursor da linha elástica.
  const [penPoints, setPenPoints] = useState<Vec2[]>([])
  const [penCursor, setPenCursor] = useState<Vec2 | null>(null)
  // Barra de espaço segurada = Mão temporária (qualquer ferramenta).
  const [spaceHeld, setSpaceHeld] = useState(false)
  /**
   * Só para o CURSOR (mão aberta → fechada). O gesto vive num ref de propósito
   * (pointermove não re-renderiza), então o estado liga e desliga apenas nas
   * BORDAS do pan: dois renders por arrasto, nenhum durante o movimento.
   */
  const [panning, setPanning] = useState(false)
  /**
   * A guia que está sendo arrastada para FORA da área rolável (soltar ali a apaga): só o id,
   * e só nas BORDAS (entrou/saiu), como o `panning`. A linha ganha `data-guide-leaving` e o
   * tracejado, para a criança ver que vai apagar antes de soltar.
   */
  const [leavingGuideId, setLeavingGuideId] = useState<string | null>(null)
  const gestureRef = useRef<Gesture | null>(null)
  const gradientDoneRef = useRef<HTMLButtonElement>(null)
  const maskDoneRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (gradientAdjustShapeId) gradientDoneRef.current?.focus()
  }, [gradientAdjustShapeId])
  useEffect(() => {
    if (!gradientAdjustShapeId) return
    function onKey(event: globalThis.KeyboardEvent): void {
      if (event.key !== 'Escape' || isPintaModalOpen()) return
      event.preventDefault()
      event.stopImmediatePropagation()
      endGradientAdjust()
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true })
  }, [gradientAdjustShapeId, endGradientAdjust])
  useEffect(() => {
    if (maskEditId) maskDoneRef.current?.focus()
  }, [maskEditId])
  useEffect(() => {
    if (!maskEditId) return
    function onKey(event: globalThis.KeyboardEvent): void {
      if (event.key !== 'Escape' || isPintaModalOpen()) return
      event.preventDefault()
      event.stopImmediatePropagation()
      endMaskEdit()
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true })
  }, [maskEditId, endMaskEdit])
  // O solto no `document` (para o gesto acabar mesmo FORA do palco) e a versão mais
  // recente do `endGesture`: o listener nasce num render, e o laço/a prévia mudam depois.
  const dragCleanupRef = useRef<(() => void) | null>(null)
  const endGestureRef = useRef<(event?: StagePointerEnd) => void>(() => undefined)
  // A versão mais recente do movimento, para o `document` alimentar o gesto quando
  // o capture do ponteiro não existe (mesmo motivo do `endGestureRef`).
  const pointerMoveRef = useRef<(event: StagePointer) => void>(() => undefined)
  useEffect(() => () => dragCleanupRef.current?.(), [])
  // O arrasto que nasce na RÉGUA (criar guia) não passa pelo `<svg>`: ouve o document direto.
  const guideDragCleanupRef = useRef<(() => void) | null>(null)
  useEffect(() => () => guideDragCleanupRef.current?.(), [])
  // Ctrl/Cmd+Enter salva o texto: o Enter cru pertence à quebra de linha.
  const textFormRef = useRef<HTMLFormElement>(null)

  // Trocar de quadro/tile é trocar de documento: prévia e gesto não migram.
  // (A seleção é resetada pelo VectorEditorScope, dono dela.)
  // biome-ignore lint/correctness/useExhaustiveDependencies: as deps são o GATILHO (mudou o quadro/tile ativo), não leituras
  useEffect(() => {
    // Gesto vivo atravessando a troca (atalho `.`/`,` com o mouse pressionado):
    // FECHA pelo `endGesture`, que commita o que já foi arrastado com a entrada de
    // undo dele. Zerar o ref por fora deixava a forma movida SEM desfazer. A única
    // exceção é o desenho em andamento: a prévia pertence ao documento que saiu, e
    // o commit cairia no quadro novo, então ela é descartada como sempre foi.
    if (gestureRef.current?.kind === 'draw') {
      gestureRef.current = null
      dragCleanupRef.current?.()
      dragCleanupRef.current = null
    } else {
      endGestureRef.current()
    }
    setPreview(null)
    setMarquee(null)
    setPenPoints([])
    setPenCursor(null)
    // O `endGesture` já solta o `panning` do pan; aqui é a rede para o descarte do
    // desenho, senão o cursor ficava preso na mão fechada.
    setPanning(false)
  }, [animationId, frameIndex])

  // Zoom no MEIO de um gesto (rolagem do mouse, Ctrl+=): o `docPerPx` e o
  // `startClient` capturados no `pointerdown` deixam de valer e a forma fugiria do
  // cursor. Fecha o gesto antes de qualquer movimento ser lido no zoom novo (o que
  // já foi arrastado fica, com a entrada de undo dele). Layout effect de
  // propósito: nenhum `pointermove` entra entre a pintura e ele.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a dep é o GATILHO (mudou o zoom), não leitura
  useLayoutEffect(() => {
    if (gestureRef.current) endGestureRef.current()
  }, [zoom])

  useLayoutEffect(() => {
    const gesture = gestureRef.current
    if (tool !== 'line' && gesture?.kind === 'draw' && gesture.shape?.type === 'line')
      endGestureRef.current()
  }, [tool])

  useLayoutEffect(() => {
    if (!gradientAdjustShapeId && gestureRef.current?.kind === 'gradient') endGestureRef.current()
  }, [gradientAdjustShapeId])

  useLayoutEffect(() => {
    if (!maskEditId && gestureRef.current?.kind === 'move') endGestureRef.current()
  }, [maskEditId])

  // Faísca: o desenho inteiro à vista ao abrir e sempre que o palco muda de tamanho (girar o
  // tablet, abrir a barra do navegador). Sem `ResizeObserver` (happy-dom), só ao abrir.
  const zoomToFitRef = useRef(zoomToFit)
  zoomToFitRef.current = zoomToFit
  useLayoutEffect(() => {
    if (!faiscaLayout) return
    zoomToFitRef.current()
    const stage = stageRef.current
    if (!stage || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => zoomToFitRef.current())
    observer.observe(stage)
    return () => observer.disconnect()
  }, [faiscaLayout, stageRef])

  const { lesson } = usePintaApp()
  const kids = usePecasDoKids()
  useFolhaInteira({
    ligado: kids && Boolean(lesson) && !faiscaLayout,
    palco: stageRef,
    session,
    largura: doc.width,
    altura: doc.height,
    folga: 24,
  })

  // Trocar de ferramenta descarta os pontos pendentes da Caneta.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a dep é o GATILHO (trocou de ferramenta), não leitura
  useEffect(() => {
    setPenPoints([])
    setPenCursor(null)
  }, [tool])

  // Conta-gotas ligado: abre as figuras deste quadro ANTES do toque. A cor de uma
  // figura é o pixel sob o dedo, e lê-lo tem que ser síncrono (o `preventDefault`
  // do pointerdown na captura é o que segura o foco da janelinha do degradê).
  // A captura também liga o `picker`, então os dois caminhos ficam cobertos.
  useEffect(() => {
    if (tool !== 'picker') return
    const sources = resolveMaskScene(doc.shapes)
      .painted.filter((shape) => shape.type === 'image')
      .map((shape) => (shape.type === 'image' ? shape.src : ''))
    if (sources.length === 0) return
    void primeImageSources(sources)
  }, [tool, doc.shapes])

  // Fechar o desenho larga as figuras abertas: um `ImageBitmap` segurado em JS
  // não é reclamável, e um cenário de adesivos guarda dezenas de MB de RGBA.
  useEffect(() => () => clearImageSampleCache(), [])

  // Enter fecha a forma da Caneta; Esc descarta os pontos. Registrado só com
  // pontos pendentes; ignora campos de texto E botões (Enter ativa botão).
  //
  // ⚠️ Em CAPTURA (`capture: true`): este listener é re-registrado a cada ponto, o
  // que o mandava para o FIM da fila do `window` — depois dos atalhos de AÇÃO
  // (`useActionShortcuts`, registrados uma vez na montagem). Sem a captura, o Enter
  // que fecha a Caneta também dava play na prévia, e o Esc também soltava a
  // seleção. Em captura ele roda ANTES de todos e o `preventDefault` avisa o resto.
  // biome-ignore lint/correctness/useExhaustiveDependencies: finishPen lê o estado vivo; re-registra por tool/pontos
  useEffect(() => {
    if (tool !== 'pen' || penPoints.length === 0) return
    function onKey(event: globalThis.KeyboardEvent): void {
      if (isInteractiveControlTarget(event.target)) return
      // Com um modal do Pinta aberto (a ajuda `?`, por exemplo) o Esc é do modal — não pode
      // descartar os pontos da Caneta por trás dele; e o Enter no card não fecha a forma.
      if (isPintaModalOpen()) return
      if (event.key === 'Enter') {
        event.preventDefault()
        finishPen(penPoints)
      } else if (event.key === 'Escape') {
        event.preventDefault()
        setPenPoints([])
        setPenCursor(null)
      }
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true })
  }, [tool, penPoints])

  // Segurar ESPAÇO vira a Mão na hora (padrão dos programas de desenho).
  // Botões ficam de fora (espaço é o clique deles); soltar no meio de um
  // arrasto deixa o gesto de pan terminar sozinho.
  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent): void {
      if (event.key !== ' ') return
      if (isInteractiveControlTarget(event.target)) return
      event.preventDefault()
      setSpaceHeld(true)
    }
    function onKeyUp(event: globalThis.KeyboardEvent): void {
      if (event.key === ' ') setSpaceHeld(false)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  useWheelZoom(stageRef, svgRef)

  // O documento encolheu (outra peça/quadro menor): guia fora dele voltaria invisível, mas
  // contando no teto e acendendo o "Limpar". Traz todas para a borda.
  useEffect(() => {
    session.getState().clampGuides(doc.width, doc.height)
  }, [session, doc.width, doc.height])

  const gridSpacing = gridSpacingFor(doc.width, doc.height)

  /** Encaixa na grade quando ela está LIGADA (desenho de formas, mover, redimensionar). */
  function maybeSnap(point: Vec2): Vec2 {
    return showGrid ? snapPoint(point, gridSpacing) : point
  }

  function svgPoint(event: { clientX: number; clientY: number }): Vec2 {
    const svg = svgRef.current
    const rect = svg?.getBoundingClientRect()
    // Guarda anti-NaN: com o palco sem medida (happy-dom, layout ainda não
    // feito) devolve a origem em vez de dividir por zero.
    if (!svg || !rect || !doc || rect.width < 1 || rect.height < 1) return { x: 0, y: 0 }
    return {
      x: ((event.clientX - rect.left) / rect.width) * doc.width,
      y: ((event.clientY - rect.top) / rect.height) * doc.height,
    }
  }

  /** Unidades do documento por pixel de TELA (o zoom real do palco, medido agora). */
  function docPerPxNow(): number {
    const rect = svgRef.current?.getBoundingClientRect()
    return rect && rect.width >= 1 ? doc.width / rect.width : 1 / zoom
  }

  /**
   * O ponto do gesto (documento) a partir do delta de TELA desde o `pointerdown`.
   * O retângulo do palco pode mudar no meio do gesto (a faixa da seleção nasce logo
   * depois do clique e empurra o palco); medi-lo de novo a cada `pointermove`
   * injetava um delta falso e a forma teleportava para longe do mouse.
   */
  function gesturePoint(
    gesture: { start: Vec2; startClient: Vec2; docPerPx: number },
    event: { clientX: number; clientY: number },
  ): Vec2 {
    return {
      x: gesture.start.x + (event.clientX - gesture.startClient.x) * gesture.docPerPx,
      y: gesture.start.y + (event.clientY - gesture.startClient.y) * gesture.docPerPx,
    }
  }

  /**
   * ⚠⚠ A alça só vale depois de um arrasto de VERDADE (18/09/2026).
   *
   * As alças medem 14px de tela e se estendem 7px para DENTRO da caixa, então num alvo pequeno
   * (um texto de uma palavra em zoom baixo) elas cobrem quase tudo. Sem limiar, a tremida de
   * um ou dois pixels do segundo clique de um duplo clique já era um redimensionamento de
   * verdade — e no texto o `scaleShape` escala o `fontSize` com fator de até 0,05, ou seja,
   * a palavra praticamente SUMIA. É a leitura literal do "ele apaga" que ela relatou.
   *
   * O limiar é em pixels de TELA (como todo o resto dos gestos: o palco pode mudar de lugar no
   * meio) e é um LATCH: passou uma vez, o gesto segue inteiro até o solto, inclusive voltando
   * para perto do começo — senão não daria para desfazer o arrasto arrastando de volta.
   */
  const ALCA_LIMIAR_PX = 4
  const alcaMoveuRef = useRef(false)

  function alcaAindaParada(
    gesture: { startClient: Vec2 },
    event: { clientX: number; clientY: number },
  ): boolean {
    if (alcaMoveuRef.current) return false
    const dx = event.clientX - gesture.startClient.x
    const dy = event.clientY - gesture.startClient.y
    if (Math.hypot(dx, dy) < ALCA_LIMIAR_PX) return true
    alcaMoveuRef.current = true
    return false
  }

  /**
   * Abre um gesto: captura o ponteiro no palco e, de todo jeito, ouve o solto no
   * `document`. Sem isto, soltar FORA do `<svg>` (alvo pequeno em zoom baixo) com o
   * capture perdido deixava o gesto preso e o palco "morto" até recarregar.
   */
  function beginGesture(gesture: Gesture): void {
    dragCleanupRef.current?.()
    gestureRef.current = gesture
    alcaMoveuRef.current = false
    const captured = svgRef.current
      ? safeSetPointerCapture(svgRef.current, gesture.pointerId)
      : false
    dragCleanupRef.current = addPointerDragListeners(document, {
      pointerId: gesture.pointerId,
      // Com o capture, o `<svg>` recebe TODO movimento e o document só ouve o
      // solto. Sem ele (capture recusado ou inexistente), quem vê o ponteiro fora
      // do palco é o document: sem esta rede, arrastar para fora do `<svg>`
      // congelava a forma. Dentro do palco o `onPointerMove` do React já tratou o
      // mesmo evento, daí o filtro pelo alvo (senão o movimento seria lido 2x).
      onMove: captured
        ? () => undefined
        : (event) => {
            if (svgRef.current?.contains(event.target as Node | null)) return
            pointerMoveRef.current(event)
          },
      onEnd: (event) => endGestureRef.current(event),
    })
  }

  function startGradientGesture(
    handle: GradientHandle,
    event: PointerEvent<SVGCircleElement>,
  ): void {
    event.stopPropagation()
    event.preventDefault()
    if (!event.isPrimary || !gradientAdjustShapeId || gestureStillActive()) return
    const baseShapes = currentShapes()
    const shape = baseShapes.find((candidate) => candidate.id === gradientAdjustShapeId)
    if (!shape || shape.locked || shape.hidden || !isVectorGradient(shape.fill)) return
    beginGesture({
      kind: 'gradient',
      pointerId: event.pointerId,
      shapeId: shape.id,
      handle,
      start: svgPoint(event),
      startClient: { x: event.clientX, y: event.clientY },
      docPerPx: docPerPxNow(),
      base: editor.getState().asset,
      baseShapes,
    })
  }

  function nudgeGradientHandle(
    handle: GradientHandle,
    event: ReactKeyboardEvent<SVGCircleElement>,
  ): void {
    const { key } = event
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) return
    event.preventDefault()
    event.stopPropagation()
    if (!gradientAdjustShapeId) return
    const shapes = currentShapes()
    const shape = shapes.find((candidate) => candidate.id === gradientAdjustShapeId)
    if (!shape || !isVectorGradient(shape.fill) || shape.locked || shape.hidden) return
    const geometry = gradientGeometry(shape.fill)
    const step = event.shiftKey ? 0.1 : 0.02
    const dx = key === 'ArrowRight' ? step : key === 'ArrowLeft' ? -step : 0
    const dy = key === 'ArrowDown' ? step : key === 'ArrowUp' ? -step : 0
    let point: Vec2
    if (geometry.type === 'radial') {
      if (handle === 'radius') {
        const side = geometry.center.x + geometry.radius <= 1 ? 1 : -1
        const radiusDelta = dx * side + (key === 'ArrowUp' ? step : key === 'ArrowDown' ? -step : 0)
        point = { x: geometry.center.x + geometry.radius + radiusDelta, y: geometry.center.y }
      } else {
        point = { x: geometry.center.x + dx, y: geometry.center.y + dy }
      }
    } else {
      const current = handle === 'start' ? geometry.start : geometry.end
      point = { x: current.x + dx, y: current.y + dy }
    }
    const fill = moveGradientHandle(shape.fill, handle, point)
    if (fill === shape.fill) return
    commitShapes(
      shapes.map((candidate) => (candidate.id === shape.id ? { ...candidate, fill } : candidate)),
    )
  }

  /**
   * `pointerdown` primário com gesto vivo: se o ponteiro daquele gesto já não está
   * capturado, o gesto é um resto (um solto que nunca chegou) e é fechado aqui, para
   * o palco nunca ficar preso. Devolve `true` quando o gesto vivo ainda vale.
   */
  function gestureStillActive(): boolean {
    const gesture = gestureRef.current
    if (!gesture) return false
    if (svgRef.current?.hasPointerCapture?.(gesture.pointerId)) return true
    // Um novo pointerdown já é outro ciclo, mesmo quando o navegador reutiliza o
    // mesmo pointerId. Sem captura, o gesto anterior é necessariamente órfão.
    endGestureRef.current({ pointerId: gesture.pointerId })
    return false
  }

  /** A posição, no eixo pedido, de um ponteiro que está na RÉGUA (em unidades do documento). */
  function guidePosFromClient(
    axis: GuideAxis,
    event: { clientX: number; clientY: number },
  ): number {
    const at = svgPoint(event)
    return axis === 'x' ? at.x : at.y
  }

  /** O ponto de tela está dentro da área rolável do palco (o papel e a folga em volta)? */
  function insideScroller(client: Vec2): boolean {
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect || rect.width < 1 || rect.height < 1) return false
    return (
      client.x >= rect.left &&
      client.x <= rect.right &&
      client.y >= rect.top &&
      client.y <= rect.bottom
    )
  }

  /**
   * Puxar uma guia da RÉGUA: uma fantasma tracejada segue o ponteiro; soltar DENTRO do palco
   * cria a guia, soltar fora (na régua, na caixa, fora da janela) cancela. Não passa pelo
   * `beginGesture`: o ponteiro não é do `<svg>` (a captura nele falharia).
   */
  function startGuideFromRuler(axis: GuideAxis, event: PointerEvent<SVGSVGElement>): void {
    if (!event.isPrimary || gestureStillActive()) return
    event.preventDefault()
    // Puxar com as guias ESCONDIDAS as mostra de novo (como o Illustrator): senão a criança
    // criava uma guia invisível, que contava no teto sem aparecer.
    if (!session.getState().showGuides) session.getState().toggleGuides()
    guideDragCleanupRef.current?.()
    const docSize = axis === 'x' ? doc.width : doc.height
    setGhostGuide({ axis, pos: clampGuidePos(guidePosFromClient(axis, event), docSize) })
    guideDragCleanupRef.current = addPointerDragListeners(document, {
      pointerId: event.pointerId,
      onMove: (move) =>
        setGhostGuide({ axis, pos: clampGuidePos(guidePosFromClient(axis, move), docSize) }),
      onEnd: (end) => {
        guideDragCleanupRef.current = null
        setGhostGuide(null)
        if (end.type === 'pointercancel') return
        if (!insideScroller({ x: end.clientX, y: end.clientY })) return
        const added = session.getState().addGuide(axis, guidePosFromClient(axis, end), docSize)
        if (!added) showToast(COPY.tools.guideLimit)
      },
    })
  }

  /** Pegar uma guia para mover (só com a Selecionar e destravada, ver `guidesInteractive`). */
  function handleGuideDown(guide: StageGuide, event: PointerEvent<SVGElement>): void {
    // Espaço segurado = Mão: o toque desce ao palco e faz o pan, não move a guia.
    if (spaceHeld) return
    if (!guidesInteractive || !event.isPrimary || gestureStillActive()) return
    event.stopPropagation()
    const client = { x: event.clientX, y: event.clientY }
    beginGesture({
      kind: 'guideMove',
      pointerId: event.pointerId,
      id: guide.id,
      axis: guide.axis,
      start: guide.pos,
      startClient: client,
      docPerPx: docPerPxNow(),
      lastClient: client,
    })
  }

  /** Começa a MOVER a forma tocada (com o grupo dela e a seleção, como sempre). */
  function startMoveGesture(shape: VectorShape, event: PointerEvent<Element>, at: Vec2): void {
    const shapes = currentShapes()
    const editedMask = maskEditId
      ? shapes.find((candidate) => candidate.id === maskEditId)
      : undefined
    const target = editedMask ?? shape
    if (target.locked === true) {
      showToast(COPY.layers.lockedShapeWarning)
      return
    }
    const clicked = editedMask ? [editedMask.id] : expandToSelectionUnits(shapes, [shape.id])
    const ids = event.shiftKey
      ? [...new Set([...selectedIds, ...clicked])]
      : selectedIds.includes(shape.id)
        ? selectedIds
        : clicked
    if (!editedMask && selectionHasLockedMaskMember(shapes, ids)) {
      showToast(COPY.layers.lockedShapeWarning)
      return
    }
    if (!editedMask) setSelectedIds(ids)
    beginGesture({
      kind: 'move',
      pointerId: event.pointerId,
      start: at,
      startClient: { x: event.clientX, y: event.clientY },
      docPerPx: docPerPxNow(),
      base: editor.getState().asset,
      baseShapes: shapes,
      ids: editedMask ? [editedMask.id] : ids,
    })
  }

  /** Uma guia é uma reta de borda a borda do documento no eixo dela. */
  function guideLineAttrs(
    axis: GuideAxis,
    pos: number,
  ): { x1: number; x2: number; y1: number; y2: number } {
    return axis === 'x'
      ? { x1: pos, x2: pos, y1: 0, y2: doc.height }
      : { x1: 0, x2: doc.width, y1: pos, y2: pos }
  }

  function drawPreview(start: Vec2, current: Vec2, points: Vec2[]): VectorShape | null {
    switch (tool) {
      case 'brush':
        // Capped: garante que o `d` criado SEMPRE passa no sanitize do load.
        return makePath(smoothStrokeToPathCapped(points, 1.2), style)
      case 'rect':
        return makeRect(start, current, style, rectRadius, rectCorners)
      case 'ellipse':
        return makeEllipse(start, current, style)
      case 'line':
        return makeLine(start, current, style)
      case 'polygon':
        return makePolygon(start, current, polygonSides, style)
      case 'star':
        return makeStar(start, current, starTips, style)
      default:
        return null
    }
  }

  /** Inicia o gesto de pan (Mão OU espaço segurado). */
  function startPan(event: PointerEvent<SVGSVGElement>): void {
    const stage = stageRef.current
    if (!stage) return
    beginGesture({
      kind: 'pan',
      pointerId: event.pointerId,
      startClient: { x: event.clientX, y: event.clientY },
      startScroll: { x: stage.scrollLeft, y: stage.scrollTop },
    })
    setPanning(true)
  }

  /** Fecha a forma da Caneta (Enter, duplo clique ou clique perto do início). */
  function finishPen(points: Vec2[]): void {
    setPenPoints([])
    setPenCursor(null)
    // Duplo clique deixa um ponto duplicado no fim: pontos coladinhos caem.
    const cleaned = points.filter((p, i) => {
      const prev = points[i - 1]
      return !prev || Math.hypot(p.x - prev.x, p.y - prev.y) >= 0.5
    })
    if (cleaned.length < 3) return
    const shape = makePolygonFromPoints(cleaned, style)
    commitShapes([...currentShapes(), shape])
    setSelectedIds([shape.id])
  }

  /**
   * Conta ao leitor de tela o que acabou de entrar no quadradinho. O nome vem do
   * `colorNameFor` porque a cor de uma figura quase nunca está na paleta, e um
   * hex cru é lido letra a letra.
   */
  function announcePicked(hex: string): void {
    const channel = activeChannel === 'stroke' ? COPY.vector.stroke : COPY.vector.fill
    // "Sem cor" é rótulo de botão; no meio de uma frase vai em minúscula.
    const color = hex === 'none' ? COPY.vector.none.toLowerCase() : colorNameFor(hex)
    setPickAnnounce(COPY.vector.pickedColorAnnounce(channel, color))
  }

  /**
   * O recado de um toque que não virou cor. ⚠️ `loading` e `failed` são frases
   * DIFERENTES de propósito: só a primeira promete que tocar de novo funciona
   * (o `sampleImageColorAt` de fato manda abrir a figura no miss do cache);
   * uma figura que não abre nunca vai abrir, e pedir paciência ali é armadilha.
   */
  function toolToastFor(sample: ImageSample): string {
    if (sample.kind === 'loading') return COPY.vector.pickColorFigureLoading
    if (sample.kind === 'failed') return COPY.vector.pickColorFigureFailed
    return COPY.vector.pickColorMiss
  }

  /** O mesmo, na captura: lá o pixel vazio é recusa (a ponta precisa de cor). */
  function captureToastFor(sample: ImageSample): string {
    if (sample.kind === 'transparent') return COPY.vector.pickColorFigureHoleTake
    return toolToastFor(sample)
  }

  /** A Borracha: tira a forma de cima sob o ponto, sem desfazer próprio (o gesto fecha um). */
  /** As formas que a Borracha e o Balde alcançam (no Construtor, só as da camada escolhida). */
  function reachableShapes(): VectorShape[] {
    const shapes = currentShapes()
    return onlyGroup ? shapes.filter((shape) => shape.groupId === onlyGroup) : shapes
  }

  function eraseAt(at: Vec2): void {
    const reach = Math.max(6 / zoom, (style.stroke?.width ?? 0) / 2)
    const hit = hitMovableShapeAt(reachableShapes(), at, reach)
    if (!hit) return
    commitShapes(
      currentShapes().filter((shape) => shape.id !== hit.id),
      false,
    )
    setSelectedIds((current) => current.filter((id) => id !== hit.id))
  }

  function handleCanvasPointerDown(event: PointerEvent<SVGSVGElement>): void {
    if (gradientAdjustShapeId) return
    if (!event.isPrimary || gestureStillActive()) return
    safeSetPointerCapture(event.currentTarget, event.pointerId)
    const at = svgPoint(event)
    if (spaceHeld) {
      startPan(event)
      return
    }
    if (maskEditId) {
      const source = currentShapes().find((shape) => shape.id === maskEditId)
      if (!source || source.locked === true) return
      const hitShape = { ...source, fill: '#000000', stroke: null }
      if (shapeHitAt(hitShape, at, 4 / zoom)) startMoveGesture(source, event, at)
      return
    }
    if (tool === 'text') {
      setTextDialog({ mode: 'new', at })
      setTextValue('')
      return
    }
    if (tool === 'pen') {
      // O teto de formas é checado no PRIMEIRO ponto (mesma régua do desenho).
      if (penPoints.length === 0 && currentShapes().length >= PINTA_LIMITS.maxShapes) {
        showToast(COPY.vector.shapeLimit)
        return
      }
      const point = maybeSnap(at)
      const first = penPoints[0]
      // Clicar perto do 1º ponto (com 3+) fecha a forma.
      if (
        first &&
        penPoints.length >= 3 &&
        Math.hypot(point.x - first.x, point.y - first.y) <= 10 / zoom
      ) {
        finishPen(penPoints)
        return
      }
      // Teto de pontos do polígono (sanitize aceita até 64).
      if (penPoints.length >= 64) return
      setPenPoints([...penPoints, point])
      setPenCursor(point)
      return
    }
    if (tool === 'eraser' || tool === 'fill') {
      // Borracha e Balde do vetor agem na forma TOCADA (a de cima, com a folga do toque). A forma
      // trancada ou escondida não é alcançada (`hitMovableShapeAt`), e o `commitShapes` é o
      // mesmo das outras mudanças: um passo de desfazer por toque.
      if (tool === 'eraser') {
        // Passar o dedo apaga (16/12/2026, "Passe o dedo para apagar."): o gesto abre aqui e
        // cada forma tocada no caminho sai; o solto fecha UM desfazer. A grossura escolhida é o
        // alcance da borracha.
        beginGesture({ kind: 'erase', pointerId: event.pointerId, base: editor.getState().asset })
        eraseAt(at)
        return
      }
      const hit = hitMovableShapeAt(reachableShapes(), at, 6 / zoom, interior)
      if (!hit) return
      const color = typeof style.fill === 'string' ? style.fill : null
      // A figura (imagem importada) não tem tinta para trocar.
      if (!color || color === 'none' || hit.type === 'image') return
      // Nas faixas, a forma fechada sem cor ganha o miolo (tocada no meio ou no fio); o traço do
      // pincel e a linha seguem pintando o fio.
      const encheMiolo = faiscaLayout && hit.fill === 'none' && isClosedShape(hit)
      commitShapes(
        currentShapes().map((shape) => {
          if (shape.id !== hit.id) return shape
          // O Balde do Construtor no "O contorno": pinta o fio (e cria um, se não havia).
          if (baldePinta === 'contorno')
            return {
              ...shape,
              stroke: { ...(shape.stroke ?? { width: style.stroke?.width ?? 2 }), color },
            } as VectorShape
          if (encheMiolo) return { ...shape, fill: color } as VectorShape
          // O traço do pincel e a linha não têm miolo: o Balde pinta o fio.
          return shape.fill === 'none' && shape.stroke
            ? { ...shape, stroke: { ...shape.stroke, color } }
            : { ...shape, fill: color }
        }),
      )
      rememberColor(color)
      return
    }
    if (tool === 'select') {
      // Forma sob o toque (com a folga do toque, que o hit-test do navegador não
      // dá: um traço vazado do pincel só acerta no fio) = MOVER, nunca laço. A
      // régua olha a GEOMETRIA (`hitTest.ts`), não a caixa: o miolo vazio de um
      // traço, de um círculo sem cor ou de uma polilinha abre o laço, e a
      // trancada nunca bloqueia a forma livre embaixo dela. Folga pequena (4px):
      // grande demais e o laço que começa PERTO de uma forma viraria mover.
      const hit = hitMovableShapeAt(currentShapes(), at, 4 / zoom, interior)
      if (hit) {
        startMoveGesture(hit, event, at)
        return
      }
      // Arrasto no fundo = LAÇO de seleção; um toque parado limpa (no solto).
      beginGesture({
        kind: 'marquee',
        pointerId: event.pointerId,
        start: at,
        additive: event.shiftKey,
      })
      setMarquee({ x: at.x, y: at.y, width: 0, height: 0 })
      return
    }
    if (tool === 'reshape') {
      // Antes isto só limpava a seleção. Agora o arrasto no fundo é o LAÇO DE
      // NÓS; o toque parado continua limpando (resolvido no solto).
      startNodeMarquee(event, at)
      return
    }
    if (tool === 'pan') {
      startPan(event)
      return
    }
    if (tool === 'picker') {
      const slack = 10 / zoom
      // CAPTURA da janelinha de cor: o toque devolve UMA cor (fill, ponta do
      // degradê mais perto, o contorno, ou o PIXEL da figura) e sai do modo.
      if (colorPick) {
        // Cancelar o pointerdown segura o FOCO: o Degradê reabre e foca o card no
        // microtask, e o mousedown de compatibilidade que viria depois moveria o
        // foco para o body (o svg não é focável). ⚠️ É por isso que a leitura do
        // pixel é SÍNCRONA (as figuras já vêm abertas pelo efeito abaixo).
        event.preventDefault()
        const picked = pickColorAt(currentShapes(), at, slack)
        // Tocar no vazio não sai do modo — ela tenta de novo, e agora sabe por quê.
        if (!picked) {
          showToast(COPY.vector.pickColorMiss)
          return
        }
        if (picked.hex) {
          endColorPick(picked.hex)
          return
        }
        // Só a figura chega aqui: forma sem cor nem entra no hit-test.
        if (picked.shape.type !== 'image') return
        const sample = sampleImageColorAt(picked.shape, at, slack)
        if (sample.kind === 'color') {
          endColorPick(sample.hex)
          return
        }
        showToast(captureToastFor(sample))
        return
      }
      // Conta-gotas: adota o estilo da forma mais AO TOPO sob o toque (bbox com a
      // folga do toque — o clique de forma borbulha até aqui porque não é a
      // ferramenta de seleção). `adoptStyle` muda SÓ o estilo vigente (não
      // re-estiliza a seleção).
      const hit = hitShapeAt(currentShapes(), at, slack)
      if (!hit) {
        showToast(COPY.vector.pickColorMiss)
        return
      }
      // ⭐ FIGURA: não há estilo para copiar (ela nasce `fill: 'none'`, e adotá-lo
      // APAGAVA a cor da criança em silêncio) — há UM pixel. Ele vai para o canal
      // ativo, que é o que os dois quadradinhos da caixa já dizem. ⚠️ A `opacity`
      // da figura NÃO é adotada de propósito: ela é do decalque, não da cor.
      if (hit.type === 'image') {
        const sample = sampleImageColorAt(hit, at, slack)
        if (sample.kind === 'color') {
          adoptChannelColor(sample.hex)
          rememberColor(sample.hex)
          announcePicked(sample.hex)
          return
        }
        // Pixel vazio arma o "sem cor" no quadradinho — só o estilo vigente, ao
        // contrário do "Sem cor" da paleta, que re-estiliza a seleção. Calado,
        // seria indistinguível do defeito antigo: por isso o recado.
        if (sample.kind === 'transparent') {
          adoptChannelColor('none')
          announcePicked('none')
          showToast(COPY.vector.pickColorFigureHole)
          return
        }
        showToast(toolToastFor(sample))
        return
      }
      adoptStyle({
        fill: hit.fill,
        stroke: hit.stroke ? { ...hit.stroke } : null,
        opacity: hit.opacity,
      })
      if (typeof hit.fill === 'string' && hit.fill !== 'none') rememberColor(hit.fill)
      if (hit.stroke) rememberColor(hit.stroke.color)
      return
    }
    if (currentShapes().length >= PINTA_LIMITS.maxShapes) {
      showToast(COPY.vector.shapeLimit)
      return
    }
    // Formas encaixam o PONTO INICIAL na grade; o pincel fica livre.
    const start = tool === 'brush' ? at : maybeSnap(at)
    const shape = drawPreview(start, start, [at])
    const client = { x: event.clientX, y: event.clientY }
    beginGesture({
      kind: 'draw',
      pointerId: event.pointerId,
      start,
      points: [at],
      startClient: client,
      lastClient: client,
      shape,
    })
    setPreview(shape)
  }

  function handleShapePointerDown(shape: VectorShape, event: PointerEvent<SVGElement>): void {
    if (gradientAdjustShapeId) {
      event.stopPropagation()
      return
    }
    // Espaço segurado: deixa o evento SUBIR até o palco (vira pan).
    if (spaceHeld) return
    if (maskEditId) {
      if (!event.isPrimary || gestureStillActive()) return
      event.stopPropagation()
      if (svgRef.current) safeSetPointerCapture(svgRef.current, event.pointerId)
      const source = currentShapes().find((candidate) => candidate.id === maskEditId)
      if (source) startMoveGesture(source, event, svgPoint(event))
      return
    }
    // ⭐⭐ Ferramenta TEXTO em cima de um texto que JÁ EXISTE: edita aquele texto (18/09/2026).
    // Relato dela: "não estou conseguindo editar um texto, quando seleciono para editar ele
    // apaga". Este é o gesto intuitivo — pegar a ferramenta de escrever e tocar na palavra — e
    // até aqui ele ATRAVESSAVA a forma (a saída cedo logo abaixo não pára a propagação), caía no
    // palco e abria a janela em `mode: 'new'` com o campo VAZIO. Salvando, nascia um SEGUNDO
    // texto por cima do primeiro, o que na tela parece o texto ter virado outra coisa.
    // ⚠ Trancada segue atravessando, como no resto do palco: para o mouse ela não está ali.
    if (tool === 'text' && shape.type === 'text' && event.isPrimary && !gestureStillActive()) {
      event.stopPropagation()
      // ⚠ Trancado, o gesto AVISA em vez de atravessar. Atravessando (que é o que o resto do
      // palco faz com a trancada) ele caía no palco e criava um texto NOVO por cima dela —
      // reproduzindo, para um texto trancado, exatamente o "selecionei para editar e ele apagou"
      // que este lote veio consertar. Achado do full review de 18/09/2026.
      if (shape.locked === true) {
        showToast(COPY.layers.lockedShapeWarning)
        return
      }
      abrirEdicaoDeTexto(shape)
      return
    }
    if ((tool !== 'select' && tool !== 'reshape') || !event.isPrimary || gestureStillActive())
      return
    // Trancada: o clique ATRAVESSA para o palco (sem stopPropagation) — para o
    // mouse ela não está ali. Selecionar trancada é gesto do PAINEL Camadas.
    if (shape.locked === true) return
    event.stopPropagation()
    if (svgRef.current) safeSetPointerCapture(svgRef.current, event.pointerId)
    // Reshape: só seleciona (single) — quem arrasta o corpo NÃO move; os nós é
    // que reshapeiam.
    if (tool === 'reshape') {
      // Forma diferente da que esta em edicao: so troca o alvo.
      if (!nodeTarget || nodeTarget.id !== shape.id || !nodePath) {
        setSelectedIds([shape.id])
        return
      }
      // Na forma em edicao, tocar EM CIMA do traco acrescenta um ponto. A folga
      // acompanha a espessura: traco grosso e mais facil de acertar, e o browser
      // ja confirmou que o toque pegou a forma.
      const frame = nodeFrameOf(nodeTarget)
      const local = toLocalPoint(frame, svgPoint(event))
      const slack = 10 / zoom + (nodeTarget.stroke?.width ?? 0) / 2
      const hit = nearestOnPath(nodePath, local, slack)
      if (hit) {
        insertNodeOnSegment(hit.segmentIndex, hit.t)
        return
      }
      // Tocou no miolo de uma forma preenchida: vale como laco de nos.
      startNodeMarquee(event, svgPoint(event))
      return
    }
    startMoveGesture(shape, event, svgPoint(event))
  }

  function handleResizeDown(
    handle: { id: ResizeHandleId; fx: number; fy: number },
    bounds: Bounds,
    event: PointerEvent<SVGElement>,
  ): void {
    if (spaceHeld || transformShapes.length === 0 || !event.isPrimary || gestureStillActive())
      return
    // Ferramenta sem alças (pincel, caneta, texto, mão) ou forma pequena demais para
    // elas: o toque desce ao palco e desenha.
    if (!handlesUsable) return
    event.stopPropagation()
    // Redimensionar escala a seleção INTEIRA em torno da mesma âncora — com
    // trancada dentro, escalar só as livres desmontaria o arranjo. Avisa e sai.
    if (transformShapes.some((s) => s.locked === true)) {
      showToast(COPY.layers.lockedShapeWarning)
      return
    }
    if (svgRef.current) safeSetPointerCapture(svgRef.current, event.pointerId)
    const anchor = {
      x: bounds.x + (1 - handle.fx) * bounds.width,
      y: bounds.y + (1 - handle.fy) * bounds.height,
    }
    beginGesture({
      kind: 'resize',
      pointerId: event.pointerId,
      handle: handle.id,
      anchor,
      start: svgPoint(event),
      startClient: { x: event.clientX, y: event.clientY },
      docPerPx: docPerPxNow(),
      base: editor.getState().asset,
      // 1 forma OU várias: todas escalam em torno da mesma âncora.
      baseShapes: transformShapes,
    })
  }

  function handleRotateDown(center: Vec2, event: PointerEvent<SVGElement>): void {
    if (spaceHeld || transformShapes.length === 0 || !event.isPrimary || gestureStillActive())
      return
    // Ferramenta sem alças (pincel, caneta, texto, mão) ou forma pequena demais para
    // elas: o toque desce ao palco e desenha.
    if (!handlesUsable) return
    event.stopPropagation()
    // Mesma régua do redimensionar: o giro é da seleção inteira.
    if (transformShapes.some((s) => s.locked === true)) {
      showToast(COPY.layers.lockedShapeWarning)
      return
    }
    if (svgRef.current) safeSetPointerCapture(svgRef.current, event.pointerId)
    const at = svgPoint(event)
    beginGesture({
      kind: 'rotate',
      pointerId: event.pointerId,
      center,
      startAngle: Math.atan2(at.y - center.y, at.x - center.x),
      start: at,
      startClient: { x: event.clientX, y: event.clientY },
      docPerPx: docPerPxNow(),
      base: editor.getState().asset,
      // 1 forma OU várias: mesmo espelho do handleResizeDown.
      baseShapes: transformShapes,
    })
  }

  function startPivotGesture(event: PointerEvent<SVGCircleElement>): void {
    event.stopPropagation()
    event.preventDefault()
    if (
      spaceHeld ||
      transformShapes.length === 0 ||
      transformShapes.some((shape) => shape.locked === true) ||
      !event.isPrimary ||
      gestureStillActive()
    )
      return
    if (svgRef.current) safeSetPointerCapture(svgRef.current, event.pointerId)
    beginGesture({
      kind: 'pivot',
      pointerId: event.pointerId,
      start: svgPoint(event),
      startClient: { x: event.clientX, y: event.clientY },
      docPerPx: docPerPxNow(),
      base: editor.getState().asset,
      baseShapes: transformShapes,
    })
  }

  function nudgeRotationPivot(event: ReactKeyboardEvent<SVGCircleElement>): void {
    const { key } = event
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) return
    event.preventDefault()
    event.stopPropagation()
    if (transformShapes.length === 0 || transformShapes.some((shape) => shape.locked === true))
      return
    const step = event.shiftKey ? 10 : 1
    const current = currentShapes()
    const ids = new Set(transformShapes.map((shape) => shape.id))
    const targets = current.filter((shape) => ids.has(shape.id))
    if (targets.length === 0) return
    const pivot = selectionRotationPivot(targets)
    const next = {
      x: pivot.x + (key === 'ArrowRight' ? step : key === 'ArrowLeft' ? -step : 0),
      y: pivot.y + (key === 'ArrowDown' ? step : key === 'ArrowUp' ? -step : 0),
    }
    commitShapes(
      current.map((shape) =>
        ids.has(shape.id) ? setRotationPivotPreservingAppearance(shape, next) : shape,
      ),
    )
  }

  /** Laco de nos: compartilhado pelo fundo e pelo miolo da forma em edicao. */
  function startNodeMarquee(event: PointerEvent<SVGElement>, at: Vec2): void {
    event.stopPropagation()
    if (svgRef.current) safeSetPointerCapture(svgRef.current, event.pointerId)
    beginGesture({
      kind: 'nodeMarquee',
      pointerId: event.pointerId,
      start: at,
      additive: event.shiftKey,
    })
    setMarquee({ x: at.x, y: at.y, width: 0, height: 0 })
  }

  function handleBezierDown(
    nodeIndex: number,
    which: 'in' | 'out',
    event: PointerEvent<SVGElement>,
  ): void {
    if (spaceHeld || !nodeTarget || !nodePath || !event.isPrimary || gestureStillActive()) return
    event.stopPropagation()
    if (svgRef.current) safeSetPointerCapture(svgRef.current, event.pointerId)
    const node = nodePath.nodes[nodeIndex]
    beginGesture({
      kind: 'handleMove',
      pointerId: event.pointerId,
      nodeIndex,
      which,
      mirror: node ? isSmoothNode(node) : false,
      basePath: nodePath,
      frame: nodeFrameOf(nodeTarget),
      base: editor.getState().asset,
    })
  }

  function handleNodeDown(nodeIndex: number, event: PointerEvent<SVGElement>): void {
    if (spaceHeld || !nodeTarget || !nodePath || !event.isPrimary || gestureStillActive()) return
    event.stopPropagation()
    if (svgRef.current) safeSetPointerCapture(svgRef.current, event.pointerId)
    // Tocar num no FORA da escolha passa a escolha para ele; tocar num que ja
    // esta escolhido arrasta o conjunto inteiro (padrao de editor de formas).
    const already = selectedNodes.includes(nodeIndex)
    const indices = event.shiftKey
      ? mergeNodeSelection(selectedNodes, [nodeIndex], true)
      : already
        ? selectedNodes
        : [nodeIndex]
    setSelectedNodes(indices)
    beginGesture({
      kind: 'nodeMove',
      pointerId: event.pointerId,
      shapeId: nodeTarget.id,
      indices,
      basePath: nodePath,
      frame: nodeFrameOf(nodeTarget),
      start: svgPoint(event),
      base: editor.getState().asset,
    })
  }

  /** Abre a janela do texto JÁ COM o conteúdo dentro. Ponto Único dos dois caminhos de edição. */
  function abrirEdicaoDeTexto(shape: VectorShape): void {
    if (shape.type !== 'text') return
    setTextDialog({ mode: 'edit', shapeId: shape.id })
    setTextValue(shape.text)
  }

  /** Duplo clique num TEXTO (com a Selecionar) reabre o diálogo para editar. */
  function handleShapeDoubleClick(shape: VectorShape): void {
    if (gradientAdjustShapeId) return
    if (tool !== 'select' || shape.type !== 'text') return
    if (shape.locked === true) return
    abrirEdicaoDeTexto(shape)
  }

  /**
   * O duplo clique do PALCO. Fecha a Caneta e, com a Selecionar, é a REDE do texto pequeno.
   *
   * ⚠⚠ Por que a rede precisa existir: depois do primeiro clique a forma já está selecionada
   * e as oito alças (14px de TELA cada, opacas) são desenhadas POR CIMA dela. Num texto
   * pequeno elas cobrem quase todo o glifo, então o segundo clique acerta uma alça: como os
   * dois cliques tiveram alvos diferentes, o navegador dispara o `dblclick` no ancestral comum
   * (o `<svg>`) e o `handleShapeDoubleClick` da forma NUNCA roda. Ouvindo aqui, o gesto vale
   * não importa em qual peça cada clique caiu. É por isso que o defeito era intermitente: em
   * zoom alto o texto fica maior que as alças e o caminho de sempre funciona.
   */
  function handleStageDoubleClick(event: { clientX: number; clientY: number }): void {
    if (gradientAdjustShapeId) return
    if (tool === 'pen' && penPoints.length > 0) {
      finishPen(penPoints)
      return
    }
    if (tool !== 'select') return
    const alvo = single
    if (alvo?.type !== 'text' || alvo.locked === true) return
    // ⚠⚠ Só EM CIMA do texto selecionado (com a folga das alças, que ficam meio para fora): um
    // duplo clique no vazio do papel não pode abrir a janela de um texto distante. Quem responde
    // é o `shapeHitAt`, que leva o ponto ao espaço LOCAL da forma e TRATA a rotação — a primeira
    // versão comparava com a caixa do `shapeBounds`, que a ignora (está documentado), e num texto
    // girado errava nos dois sentidos: o duplo clique em cima do glifo caía fora e o duplo
    // clique no vazio caía dentro. E a rede existe justamente para o texto pequeno, girado
    // inclusive. De quebra some a terceira cópia da régua de "o ponto está na forma?".
    if (!shapeHitAt(alvo, svgPoint(event), 8 / zoom)) return
    abrirEdicaoDeTexto(alvo)
  }

  function handlePointerMove(event: StagePointer): void {
    // Linha elástica da Caneta (sem gesto ativo).
    if (tool === 'pen' && penPoints.length > 0 && !gestureRef.current) {
      setPenCursor(svgPoint(event))
    }
    const gesture = gestureRef.current
    if (!gesture || event.pointerId !== gesture.pointerId) return

    if (gesture.kind === 'pan') {
      const stage = stageRef.current
      if (!stage) return
      stage.scrollLeft = gesture.startScroll.x - (event.clientX - gesture.startClient.x)
      stage.scrollTop = gesture.startScroll.y - (event.clientY - gesture.startClient.y)
      return
    }
    if (gesture.kind === 'guideMove') {
      gesture.lastClient = { x: event.clientX, y: event.clientY }
      // Só muda de valor nas bordas (o React ignora o `set` com o mesmo valor).
      setLeavingGuideId(insideScroller(gesture.lastClient) ? null : gesture.id)
      const delta =
        gesture.axis === 'x'
          ? event.clientX - gesture.startClient.x
          : event.clientY - gesture.startClient.y
      session
        .getState()
        .moveGuide(
          gesture.id,
          gesture.start + delta * gesture.docPerPx,
          gesture.axis === 'x' ? doc.width : doc.height,
        )
      return
    }

    const at = svgPoint(event)

    if (gesture.kind === 'erase') {
      eraseAt(at)
      return
    }

    if (gesture.kind === 'marquee') {
      setMarquee({
        x: Math.min(gesture.start.x, at.x),
        y: Math.min(gesture.start.y, at.y),
        width: Math.abs(at.x - gesture.start.x),
        height: Math.abs(at.y - gesture.start.y),
      })
      return
    }

    if (gesture.kind === 'draw') {
      gesture.lastClient = { x: event.clientX, y: event.clientY }
      // Decimação SÓ do pincel: ponto quase em cima do anterior não acrescenta nada e
      // encareceria a re-suavização do traço a cada move. Para as formas ela era um
      // defeito: em zoom 16 são 5,6 px de tela, e um arrasto de 4 px nunca atualizava
      // a prévia da linha.
      const last = gesture.points[gesture.points.length - 1]
      if (
        tool === 'brush' &&
        last &&
        Math.hypot(at.x - last.x, at.y - last.y) < BRUSH_MIN_POINT_DISTANCE
      )
        return
      gesture.points.push(at)
      // Grade PRIMEIRO, Shift depois: o quadrado travado fica com lado em
      // múltiplos da grade. Nada disso vale pro pincel (traço livre).
      let target = tool === 'brush' ? at : maybeSnap(at)
      // A grade encaixou o fim EM CIMA do começo, mas a mão andou: a criança arrastou
      // e viu o rastro, então algo TEM que nascer. O fim escapa da grade só neste caso
      // (arrastos maiores que meio espaçamento seguem 100% na grade).
      if (
        tool !== 'brush' &&
        target.x === gesture.start.x &&
        target.y === gesture.start.y &&
        drawDragDistance(gesture) >= DRAW_MIN_SCREEN_PX
      ) {
        target = at
      }
      const end =
        event.shiftKey && tool !== 'brush' ? constrainPoint(tool, gesture.start, target) : target
      const shape = drawPreview(gesture.start, end, gesture.points)
      gesture.shape = shape
      setPreview(shape)
      return
    }
    if (gesture.kind === 'gradient') {
      if (alcaAindaParada(gesture, event)) return
      const shape = gesture.baseShapes.find((candidate) => candidate.id === gesture.shapeId)
      if (!shape || !isVectorGradient(shape.fill)) return
      const point = gradientPointForShape(shape, gesturePoint(gesture, event))
      const fill = moveGradientHandle(shape.fill, gesture.handle, point)
      if (fill === shape.fill) {
        if (editor.getState().asset !== gesture.base) editor.getState().replace(gesture.base)
        return
      }
      commitShapes(
        gesture.baseShapes.map((candidate) =>
          candidate.id === shape.id ? { ...candidate, fill } : candidate,
        ),
        false,
      )
      return
    }
    if (gesture.kind === 'pivot') {
      if (alcaAindaParada(gesture, event)) return
      const pivot = gesturePoint(gesture, event)
      const anchored = new Map(
        gesture.baseShapes.map((shape) => {
          const next = setRotationPivotPreservingAppearance(shape, pivot)
          return [shape.id, next]
        }),
      )
      commitShapes(
        currentShapes().map((shape) => anchored.get(shape.id) ?? shape),
        false,
      )
      return
    }
    if (gesture.kind === 'move') {
      // Delta TOTAL desde o início, sobre a BASE (sem deriva); com a grade
      // ligada o delta anda em passos do espaçamento — a seleção mantém os
      // offsets internos e "pula" de cruzamento em cruzamento.
      const point = gesturePoint(gesture, event)
      let dx = point.x - gesture.start.x
      let dy = point.y - gesture.start.y
      if (showGrid) {
        dx = snapValue(dx, gridSpacing)
        dy = snapValue(dy, gridSpacing)
      }
      // Delta zero com nada pintado ainda (toque parado, ou a grade engoliu o
      // passo): sai sem trocar o asset. Trocar aqui criava objetos novos a cada
      // move (o `d` de um traço re-serializado) e, no solto, o `commitGesture`
      // gravava uma entrada de undo VAZIA, porque compara por identidade. Depois
      // de um passo pintado o delta zero segue em frente: é a volta à base.
      if (dx === 0 && dy === 0 && editor.getState().asset === gesture.base) return
      commitShapes(
        gesture.baseShapes.map((s) =>
          // Seleção mista arrasta só as LIVRES (a trancada fica plantada).
          gesture.ids.includes(s.id) && s.locked !== true ? translateShape(s, dx, dy) : s,
        ),
        false,
      )
      return
    }
    if (gesture.kind === 'resize') {
      // Tremida do duplo clique não é arrasto (ver `alcaAindaParada`).
      if (alcaAindaParada(gesture, event)) return
      const { anchor, start, baseShapes, handle } = gesture
      // Grade PRIMEIRO, Shift depois (a mesma ordem do desenho de formas). O Shift é lido
      // VIVO a cada movimento, do evento do React ou do `pointermove` nativo do `document`
      // (o `StagePointer` carrega o `shiftKey` nos dois): apertar ou soltar no meio do
      // arrasto troca o modo no próximo movimento, sem estado acumulado, porque os fatores
      // são sempre recalculados sobre a `base`.
      const point = maybeSnap(gesturePoint(gesture, event))
      const { fx, fy } = resizeFactors(handle, anchor, start, point, event.shiftKey)
      // Mesma régua do mover: fator 1 com nada pintado é ficar como está.
      if (fx === 1 && fy === 1 && editor.getState().asset === gesture.base) return
      const resized = new Map(baseShapes.map((s) => [s.id, scaleShape(s, anchor, fx, fy)]))
      commitShapes(
        currentShapes().map((s) => resized.get(s.id) ?? s),
        false,
      )
      return
    }
    if (gesture.kind === 'rotate') {
      // Mesma régua do redimensionar: gesto de alça pede arrasto de verdade.
      if (alcaAindaParada(gesture, event)) return
      const point = gesturePoint(gesture, event)
      const angle = Math.atan2(point.y - gesture.center.y, point.x - gesture.center.x)
      // Delta TOTAL sobre a base (nunca acumulado): mesma régua do mover e do
      // redimensionar, e é o que mantém o arredondamento honesto.
      const livre = ((angle - gesture.startAngle) * 180) / Math.PI
      // O Construtor: com o mouse, a alça para a cada ⅛ de volta (45°); o dedo segue livre.
      const degrees =
        rotationSnap > 0 && event.pointerType === 'mouse'
          ? Math.round(livre / rotationSnap) * rotationSnap
          : livre
      // Mesma régua do mover: giro zero com nada pintado é ficar como está.
      if (degrees === 0 && editor.getState().asset === gesture.base) return
      const rotated = new Map(
        rotateShapesAround(
          gesture.baseShapes,
          gesture.baseShapes.map((s) => s.id),
          gesture.center,
          degrees,
        ).map((s) => [s.id, s]),
      )
      commitShapes(
        currentShapes().map((s) => rotated.get(s.id) ?? s),
        false,
      )
      return
    }
    if (gesture.kind === 'nodeMarquee') {
      setMarquee({
        x: Math.min(gesture.start.x, at.x),
        y: Math.min(gesture.start.y, at.y),
        width: Math.abs(at.x - gesture.start.x),
        height: Math.abs(at.y - gesture.start.y),
      })
      return
    }
    if (gesture.kind === 'handleMove') {
      // A alca vai PARA o ponteiro (nao por delta): e o jeito que a mao espera.
      applyNodeEdit(
        setHandle(
          gesture.basePath,
          gesture.nodeIndex,
          gesture.which,
          toLocalPoint(gesture.frame, at),
          gesture.mirror,
        ),
        false,
      )
      return
    }
    if (gesture.kind === 'nodeMove') {
      // O delta é medido no espaço LOCAL dos nós: numa forma girada, arrastar
      // para a direita tem que empurrar o ponto para a direita na TELA.
      const from = toLocalPoint(gesture.frame, gesture.start)
      const to = toLocalPoint(gesture.frame, at)
      applyNodeEdit(
        moveNodes(gesture.basePath, gesture.indices, { x: to.x - from.x, y: to.y - from.y }),
        false,
      )
    }
  }

  function endGesture(event?: StagePointerEnd): void {
    const gesture = gestureRef.current
    if (!gesture) return
    if (event && event.pointerId !== gesture.pointerId) return
    // Em gestos rápidos, o ponto do solto pode vir depois do último movimento recebido.
    if (
      gesture.kind === 'draw' &&
      gesture.shape?.type === 'line' &&
      tool === 'line' &&
      event?.type === 'pointerup'
    )
      handlePointerMove(event)
    gestureRef.current = null
    dragCleanupRef.current?.()
    dragCleanupRef.current = null
    if (gesture.kind === 'pan') {
      setPanning(false)
      return
    }
    if (gesture.kind === 'guideMove') {
      setLeavingGuideId(null)
      // `pointercancel` (o navegador tomou o ponteiro: gesto do sistema, toque a mais) não é
      // um "soltar": a guia FICA, e volta para onde estava.
      if (event?.type === 'pointercancel') {
        session
          .getState()
          .moveGuide(gesture.id, gesture.start, gesture.axis === 'x' ? doc.width : doc.height)
        return
      }
      // Soltar FORA da área rolável (na régua, no canto, fora da janela) APAGA a guia: a
      // régua é a saída natural, e é o que os programas de desenho fazem. A linha já vinha
      // tracejada (`data-guide-leaving`) avisando.
      if (!insideScroller(gesture.lastClient)) session.getState().removeGuide(gesture.id)
      return
    }
    if (gesture.kind === 'marquee') {
      const box = marquee
      setMarquee(null)
      // Toque sem arrasto: clique simples no fundo, limpa (Shift preserva). Um
      // risco fino (só largura OU só altura) também é toque, não laço. A régua é
      // em px de TELA: em unidades do documento, um laço legítimo de 30px em zoom
      // 16 tem menos de 2 unidades e era lido como toque (a seleção sumia).
      if (!box || isTapBox(box)) {
        if (!gesture.additive) setSelectedIds([])
        return
      }
      const shapes = currentShapes()
      // O laço só pega formas VISÍVEIS (apagar algo invisível assustaria) e
      // DESTRANCADAS (o laço existe para mover/apagar — trancada fica de fora;
      // quem quer mexer nela usa o painel Camadas).
      const scene = resolveMaskScene(shapes)
      const hit = scene.painted
        .filter((shape) => {
          if (shape.locked === true) return false
          const bounds = maskedShapeBounds(scene, shape)
          return bounds ? boundsOverlap(bounds, box) : false
        })
        .map((shape) => shape.id)
      const expanded = expandToSelectionUnits(shapes, hit)
      setSelectedIds((current) =>
        gesture.additive ? [...new Set([...current, ...expanded])] : expanded,
      )
      return
    }
    if (gesture.kind === 'nodeMarquee') {
      const box = marquee
      setMarquee(null)
      // Toque sem arrasto: clique simples, larga os nós (Shift preserva). A
      // MESMA régua do laço de formas (em px de tela, risco fino é toque).
      if (!box || isTapBox(box)) {
        if (!gesture.additive) setSelectedNodes([])
        return
      }
      if (!nodeTarget || !nodePath) return
      const hit = nodesInBox(nodePath, nodeFrameOf(nodeTarget), box)
      setSelectedNodes((current) => mergeNodeSelection(current, hit, gesture.additive))
      return
    }
    if (gesture.kind === 'draw') {
      // A prévia do GESTO, não a do estado: o `pointerup` de um gesto rápido pode
      // chegar antes de o React ter renderizado o último `setPreview`.
      const shape = gesture.shape
      setPreview(null)
      if (!shape) return
      // Cancelamento do navegador e perda de captura descartam a prévia da linha.
      if (shape.type === 'line' && (event?.type !== 'pointerup' || tool !== 'line')) return
      // Toque sem arrasto em ferramenta de forma: nada a criar (pincel pode). A régua
      // é a distância que a MÃO andou, em px de tela (ver `DRAW_MIN_SCREEN_PX`).
      if (shape.type !== 'path' && drawDragDistance(gesture) < DRAW_MIN_SCREEN_PX) return
      commitShapes([...currentShapes(), shape])
      // A ferramenta fica ATIVA (padrão Scratch): desenhar 3 estrelas seguidas
      // não exige reescolher; a forma criada fica selecionada para ajustes.
      setSelectedIds([shape.id])
      return
    }
    if (
      (gesture.kind === 'gradient' || gesture.kind === 'pivot') &&
      event?.type === 'pointercancel'
    ) {
      editor.getState().replace(gesture.base)
      return
    }
    // move/resize/rotate/pivot: fecha o gesto com 1 entrada de undo.
    editor.getState().commitGesture(gesture.base)
  }
  endGestureRef.current = endGesture
  pointerMoveRef.current = handlePointerMove

  /** Laço degenerado (toque parado ou risco fino), medido em px de TELA. */
  function isTapBox(box: Bounds): boolean {
    return box.width * zoom < MARQUEE_MIN_SCREEN_PX || box.height * zoom < MARQUEE_MIN_SCREEN_PX
  }

  /** Quanto a mão andou desde o `pointerdown` de um desenho, em px de TELA. */
  function drawDragDistance(gesture: { startClient: Vec2; lastClient: Vec2 }): number {
    return Math.hypot(
      gesture.lastClient.x - gesture.startClient.x,
      gesture.lastClient.y - gesture.startClient.y,
    )
  }

  // Alças da seleção: com a Selecionar e com as ferramentas de FORMA (ajustar o
  // que acabou de desenhar sem trocar de ferramenta). Com pincel, caneta, texto e
  // mão elas roubavam o toque: pressionar perto de uma forma selecionada começava um
  // resize/giro em vez de desenhar.
  const handlesActive =
    !gradientAdjustShapeId && !colorPick && (tool === 'select' || SHAPE_TOOLS.has(tool))

  // As guias só respondem ao toque com a Selecionar (e destravadas): com pincel e formas um
  // traço que começa em cima da guia tem que DESENHAR, não movê-la (a mesma razão das alças).
  // Com o Espaço segurado (Mão temporária) o toque na guia tem que fazer o pan.
  const guidesInteractive =
    tool === 'select' &&
    !guidesLocked &&
    !spaceHeld &&
    !colorPick &&
    !gradientAdjustShapeId &&
    !maskEditId

  const singleBounds = single ? shapeBounds(single) : null
  const maskEditShape = maskEditId
    ? (doc.shapes.find((shape) => shape.id === maskEditId) ?? null)
    : null
  const transformShapes = maskEditShape ? [maskEditShape] : selected
  const transformSingle = transformShapes.length === 1 ? (transformShapes[0] ?? null) : null
  const transformSingleBounds = transformSingle ? shapeBounds(transformSingle) : null
  // A caixa que as alças cercam: a da forma só, ou a UNIÃO da seleção múltipla.
  const transformBounds =
    transformSingleBounds ??
    (transformShapes.length > 1 ? boundsUnion(transformShapes.map(shapeBounds)) : null)
  // As alças de redimensionar/girar de fato: com a Selecionar, sempre que ativas; com
  // uma ferramenta de FORMA, só numa caixa grande o bastante para as alças não a
  // cobrirem inteira (ver `HANDLE_MIN_SCREEN_PX`). Sem elas, o toque desce ao palco e
  // desenha a próxima forma; ajustar a pequena é com a Selecionar (V). ⚠️ A régua vale
  // para a seleção MÚLTIPLA também: as alças da união eram desenhadas só sob `handlesActive`
  // e, com uma ferramenta de forma, o toque nelas desenhava (o `handleResizeDown` saía sem
  // parar a propagação). Agora elas só aparecem quando respondem.
  const handlesUsable =
    handlesActive &&
    (tool === 'select' ||
      (transformBounds !== null &&
        transformBounds.width * zoom >= HANDLE_MIN_SCREEN_PX &&
        transformBounds.height * zoom >= HANDLE_MIN_SCREEN_PX))
  const transformPivot = transformShapes.length > 0 ? selectionRotationPivot(transformShapes) : null
  const transformCenter =
    transformSingle && transformSingleBounds
      ? rotatePoint(
          boundsCenter(transformSingleBounds),
          rotationPivotOf(transformSingle),
          transformSingle.rotation,
        )
      : transformShapes.length > 0
        ? boundsCenter(boundsUnion(transformShapes.map(shapeBounds)))
        : null
  const pivotVisible =
    handlesActive &&
    tool === 'select' &&
    transformShapes.length > 0 &&
    !transformShapes.some((shape) => shape.locked === true)
  const maskGuideShape: VectorShape | null = maskEditShape
    ? {
        ...maskEditShape,
        fill: 'none',
        stroke: { color: '#00a0c8', width: 1.5 / zoom },
        opacity: 1,
      }
    : null
  const adjustedShape = gradientAdjustShapeId
    ? doc.shapes.find((shape) => shape.id === gradientAdjustShapeId)
    : null
  const adjustedFill =
    adjustedShape && isVectorGradient(adjustedShape.fill) ? adjustedShape.fill : null
  const gradientHandles: Array<{
    handle: GradientHandle
    point: Vec2
    color: string
    label: string
  }> = []
  if (adjustedShape && adjustedFill) {
    const geometry = gradientGeometry(adjustedFill)
    if (geometry.type === 'linear') {
      gradientHandles.push(
        {
          handle: 'start',
          point: gradientDocumentPointForShape(adjustedShape, geometry.start),
          color: adjustedFill.from,
          label: COPY.vector.gradientHandleStart,
        },
        {
          handle: 'end',
          point: gradientDocumentPointForShape(adjustedShape, geometry.end),
          color: adjustedFill.to,
          label: COPY.vector.gradientHandleEnd,
        },
      )
    } else {
      const { center, radius } = geometry
      const reach =
        center.x + radius <= 1
          ? { x: center.x + radius, y: center.y }
          : { x: center.x - radius, y: center.y }
      gradientHandles.push(
        {
          handle: 'center',
          point: gradientDocumentPointForShape(adjustedShape, center),
          color: adjustedFill.from,
          label: COPY.vector.gradientHandleCenter,
        },
        {
          handle: 'radius',
          point: gradientDocumentPointForShape(adjustedShape, reach),
          color: adjustedFill.to,
          label: COPY.vector.gradientHandleRadius,
        },
      )
    }
  }
  const reshapeNodes = tool === 'reshape' && nodePath ? nodePath.nodes.map((n) => n.p) : []
  const stageWidth = Math.max(Math.round(doc.width * zoom), 1)
  const stageHeight = Math.max(Math.round(doc.height * zoom), 1)

  const documentScene = resolveMaskScene(doc.shapes)
  const onionScene = resolveMaskScene(onionShapes ?? [])
  const sourceIds = maskSourceIds(doc.shapes)
  const selectionHasMask = selected.some((shape) => shape.maskId || sourceIds.has(shape.id))
  const selectionHasCustomPivot = selected.some((shape) => shape.rotationPivot !== undefined)

  return (
    <div className="pin-stage relative flex min-h-0 min-w-0 flex-1 flex-col">
      {faiscaLayout ? null : <VectorPaperPicker value={paper} onChange={setPaper} />}
      {/* As réguas (em cima e à esquerda) embrulham a CÉLULA do palco: as barras flutuantes
          abaixo são absolutas em relação a ela, então nascem abaixo da régua de cima. Na tela
          estreita não há régua: cada px vertical conta e a tira de 24 px é pouco para o dedo. */}
      <StageRulers
        enabled={wide && showRulers && !faisca}
        stageRef={stageRef}
        contentRef={svgRef}
        docWidth={doc.width}
        docHeight={doc.height}
        zoom={zoom}
        onRulerPointerDown={startGuideFromRuler}
      >
        {/* Barra FLUTUANTE da seleção (espelho da do pixel): absoluta sobre o
          palco, fora do fluxo — aparecer/sumir não move o desenho. É a via do
          TOUCH e SÓ DELE: no desktop as mesmas ações (mais alinhar e ordem)
          moram na faixa colada na barra de cima, e ter as duas na mesma tela
          confunde. Por isso as duas compartilham `aria-label` e rótulos. */}
        {/* Região viva SEMPRE montada (vazia fora do modo): sem ela o leitor de
          tela ouve "a janela fechou" e nada mais. Texto diferente do da faixinha
          para os dois não se duplicarem na árvore. */}
        <span role="status" className="sr-only">
          {maskEditId
            ? COPY.vector.maskEditMode
            : gradientAdjustShapeId
              ? COPY.vector.gradientAdjustMode
              : colorPick
                ? `${COPY.vector.pickColorBar}. ${COPY.vector.pickColorHint}`
                : pickAnnounce}
        </span>
        {gradientAdjustShapeId ? (
          <div
            role="toolbar"
            aria-label={COPY.vector.gradientAdjustMode}
            className="pin-float absolute top-2 left-1/2 z-10 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-2 p-1 pl-3"
          >
            <span className="text-pin-text text-sm font-bold">
              {COPY.vector.gradientAdjustMode}
            </span>
            <Button ref={gradientDoneRef} variant="outline" onClick={endGradientAdjust}>
              {COPY.vector.gradientAdjustDone}
            </Button>
          </div>
        ) : null}
        {maskEditId ? (
          <div
            role="toolbar"
            aria-label={COPY.vector.maskEditMode}
            className="pin-float absolute top-2 left-1/2 z-10 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-2 p-1 pl-3"
          >
            <span className="text-pin-text text-sm font-bold">{COPY.vector.maskEditMode}</span>
            <Button ref={maskDoneRef} variant="outline" onClick={endMaskEdit}>
              {COPY.vector.maskEditDone}
            </Button>
          </div>
        ) : null}
        {/* Faixinha do modo de CAPTURA de cor (conta-gotas da janelinha): em toda
          largura, porque toque não tem Esc e o desktop precisa da dica. Ocupa o
          mesmo canto das barras flutuantes, que somem enquanto ela existe.
          `w-max`: com `left-1/2` o shrink-to-fit só enxerga a metade direita do
          palco (~188px em 375px) e a dica quebrava em três linhas; o teto de
          largura continua valendo. */}
        {colorPick ? (
          <div
            role="toolbar"
            aria-label={COPY.vector.pickColorBar}
            className="pin-float absolute top-2 left-1/2 z-10 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-2 p-1 pl-3"
          >
            <span className="text-sm font-bold text-pin-text">{COPY.vector.pickColorHint}</span>
            <ToolButton
              icon={X}
              label={COPY.vector.pickColorCancel}
              onClick={() => cancelColorPick('user')}
            />
          </div>
        ) : null}
        {tool === 'reshape' &&
        nodeTarget &&
        nodePath &&
        !wide &&
        !colorPick &&
        !gradientAdjustShapeId &&
        !maskEditId ? (
          <div
            role="toolbar"
            aria-label={COPY.vector.nodeBar}
            className="pin-float pin-scroll-x absolute top-2 left-1/2 z-10 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto p-1"
          >
            <VectorNodeActions />
          </div>
        ) : null}
        {tool !== 'reshape' &&
        selected.length > 0 &&
        !wide &&
        !faiscaLayout &&
        !colorPick &&
        !gradientAdjustShapeId &&
        !maskEditId ? (
          <div
            role="toolbar"
            aria-label={COPY.vector.selectionBar}
            className="pin-float pin-scroll-x absolute top-2 left-1/2 z-10 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto p-1"
          >
            <ToolButton icon={Copy} label={COPY.vector.selDuplicate} onClick={duplicateSelected} />
            <ToolButton
              icon={FlipHorizontal2}
              label={COPY.vector.selFlipH}
              onClick={() => flipSelected('h')}
            />
            <ToolButton
              icon={FlipVertical2}
              label={COPY.vector.selFlipV}
              onClick={() => flipSelected('v')}
            />
            <ToolButton
              icon={AlignHorizontalDistributeCenter}
              label={COPY.vector.distributeCentersH}
              disabled={!canDistributeSelected}
              onClick={() => distributeSelected('horizontal')}
            />
            <ToolButton
              icon={AlignVerticalDistributeCenter}
              label={COPY.vector.distributeCentersV}
              disabled={!canDistributeSelected}
              onClick={() => distributeSelected('vertical')}
            />
            {selected.length >= 2 ? (
              <>
                <ToolButton icon={Group} label={COPY.vector.selGroup} onClick={groupSelected} />
                <ToolButton
                  icon={SquareDashed}
                  label={COPY.vector.selCreateMask}
                  onClick={createMaskSelected}
                />
                {/* Só UNIR no toque (decisão dela). As outras três pedem enxergar
                  quem está na frente e um alvo por operação, e em 375px a barra
                  já chega a 6 alvos. O caminho de crescimento, se ela pedir, é o
                  disclosure "Cores e camadas", não esta barra. */}
                <ToolButton
                  icon={SquaresUnite}
                  label={COPY.vector.selUnite}
                  onClick={() => pathfinderSelected('unir')}
                />
              </>
            ) : null}
            {selectionHasMask ? (
              <>
                <ToolButton
                  icon={SquarePen}
                  label={COPY.vector.selEditMask}
                  onClick={beginMaskEdit}
                />
                <ToolButton
                  icon={Unlink2}
                  label={COPY.vector.selReleaseMask}
                  onClick={releaseMaskSelected}
                />
              </>
            ) : null}
            {selectionHasCustomPivot ? (
              <ToolButton
                icon={CircleDot}
                label={COPY.vector.selCenterPivot}
                onClick={centerSelectionPivot}
              />
            ) : null}
            {selected.some((s) => s.groupId) ? (
              <ToolButton icon={Ungroup} label={COPY.vector.selUngroup} onClick={ungroupSelected} />
            ) : null}
            <ToolButton icon={Trash2} label={COPY.vector.selRemove} onClick={removeSelected} />
          </div>
        ) : null}
        {/* O palco SVG: dimensão DEFINIDA (doc × zoom), centraliza quando menor
          que a área e rola quando maior. */}
        {/* `safe center` no lugar do `m-auto`: margem automática ENGOLE o que
          passa do topo/da esquerda (rolagem não vai a negativo) e o palco
          aproximado ficava com metade inalcançável. */}
        <div
          ref={stageRef}
          className="flex min-h-0 min-w-0 flex-1 overflow-auto p-2 [align-items:safe_center] [justify-content:safe_center]"
        >
          {/* O papel só ajuda a enxergar o alfa; não faz parte do SVG exportado. */}
          <div className={`pin-paper ${vectorPaperClass[paper]}`}>
            <svg
              ref={svgRef}
              width={stageWidth}
              height={stageHeight}
              viewBox={`0 0 ${doc.width} ${doc.height}`}
              className="block"
              style={{
                touchAction: 'none',
                cursor: stageCursor({
                  handTool: tool === 'pan',
                  spaceHeld,
                  panning,
                  pickerTool: tool === 'picker',
                }),
              }}
              role="img"
              aria-label={COPY.a11y.drawArea}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={endGesture}
              onPointerCancel={endGesture}
              // O navegador tirou o capture (aba escondida, gesto do sistema): fecha o gesto
              // em vez de deixar o palco preso.
              onLostPointerCapture={(event) => endGesture(event)}
              onDoubleClick={handleStageDoubleClick}
            >
              <SceneDefs shapes={doc.shapes} />
              {onionShapes ? <SceneDefs shapes={onionShapes} idPrefix="onion-" /> : null}
              {preview ? <GradientDefs shapes={[preview]} /> : null}
              {behind ? (
                <g pointerEvents="none" data-pin-vista="atras">
                  {behind}
                </g>
              ) : null}
              {/* Onion skin: o quadro ANTERIOR, apagadinho e sem eventos. Na tela da faixa é o
                  "Papel de seda" do Explorador, com os 28% do canvas. */}
              {onionShapes ? (
                <g opacity={faiscaLayout ? 0.28 : 0.3} pointerEvents="none" data-pin-onion="">
                  {onionScene.painted.map((shape) => (
                    <ShapeElement
                      key={`onion-${shape.id}`}
                      shape={shape}
                      idPrefix="onion-"
                      clipPath={
                        shape.maskId ? `url(#${clipPathId(shape.maskId, 'onion-')})` : undefined
                      }
                    />
                  ))}
                </g>
              ) : null}
              {documentScene.painted.map((shape) => (
                <ShapeElement
                  key={shape.id}
                  shape={shape}
                  clipPath={shape.maskId ? `url(#${clipPathId(shape.maskId)})` : undefined}
                  onPointerDown={(event) => handleShapePointerDown(shape, event)}
                  onDoubleClick={() => handleShapeDoubleClick(shape)}
                />
              ))}
              {maskGuideShape && maskEditId ? (
                <g
                  data-mask-guide={maskEditId}
                  pointerEvents="none"
                  strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                >
                  <ShapeElement shape={maskGuideShape} />
                </g>
              ) : null}
              {preview ? <ShapeElement shape={preview} /> : null}
              <FaceLayer vector />
              {overlay ? (
                <g pointerEvents="none" data-pin-vista="frente">
                  {overlay}
                </g>
              ) : null}

              {/* Prévia da CANETA: contorno elástico até o cursor + os pontos já
                marcados (o 1º maior = o alvo de fechar). O estilo de verdade
                entra no commit. */}
              {tool === 'pen' && penPoints.length > 0 ? (
                <g pointerEvents="none">
                  <polyline
                    points={[...penPoints, ...(penCursor ? [penCursor] : [])]
                      .map((p) => `${p.x},${p.y}`)
                      .join(' ')}
                    fill={penPoints.length >= 3 ? '#00a0c8' : 'none'}
                    fillOpacity={0.12}
                    stroke="#00a0c8"
                    strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                    strokeWidth={1.5 / zoom}
                  />
                  {penPoints.map((p, i) => (
                    <circle
                      // biome-ignore lint/suspicious/noArrayIndexKey: o índice É a identidade do ponto
                      key={`pen-${i}`}
                      cx={p.x}
                      cy={p.y}
                      r={(i === 0 ? 6 : 4) / zoom}
                      fill="#ffffff"
                      stroke="#00a0c8"
                      strokeWidth={1.5 / zoom}
                    />
                  ))}
                </g>
              ) : null}

              {/* Grade de APOIO (só no editor, nunca no export): um <pattern> e um
                <rect> — O(1) nós de DOM em qualquer documento; o traço divide
                pelo zoom para ficar fininho em qualquer aproximação. */}
              {showGrid ? (
                // Decorativa por herança: o <svg> pai é role="img" com rótulo.
                <g pointerEvents="none">
                  <defs>
                    <pattern
                      id="pin-editor-grid"
                      width={gridSpacing}
                      height={gridSpacing}
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d={`M ${gridSpacing} 0 L 0 0 0 ${gridSpacing}`}
                        fill="none"
                        stroke="#64748b"
                        strokeOpacity={0.35}
                        strokeWidth={1 / zoom}
                      />
                    </pattern>
                  </defs>
                  <rect width={doc.width} height={doc.height} fill="url(#pin-editor-grid)" />
                </g>
              ) : null}
              {/* Linhas-guia (sessão, só visuais): fúcsia, distinta do azul da seleção e do
                  cinza da grade. O traço transparente de 16 px de tela é o ALVO do toque; o
                  fino é o desenho. Nunca saem no export: não existem no asset. A que está
                  sendo arrastada para fora (`data-guide-leaving`) fica tracejada. */}
              {showGuides && (guides.length > 0 || ghostGuide) ? (
                <g data-guides pointerEvents={guidesInteractive ? 'stroke' : 'none'}>
                  {guides.map((guide) => {
                    const leaving = leavingGuideId === guide.id
                    return (
                      <g
                        key={guide.id}
                        data-guide={guide.id}
                        data-guide-axis={guide.axis}
                        data-guide-leaving={leaving ? '1' : undefined}
                        style={
                          leaving
                            ? undefined
                            : { cursor: guide.axis === 'x' ? 'col-resize' : 'row-resize' }
                        }
                        onPointerDown={(event) => handleGuideDown(guide, event)}
                      >
                        <line
                          {...guideLineAttrs(guide.axis, guide.pos)}
                          stroke="transparent"
                          strokeWidth={GUIDE_HIT_SCREEN_PX / zoom}
                        />
                        <line
                          {...guideLineAttrs(guide.axis, guide.pos)}
                          stroke="#d946ef"
                          strokeWidth={1 / zoom}
                          strokeDasharray={leaving ? `${4 / zoom} ${3 / zoom}` : undefined}
                          pointerEvents="none"
                        />
                      </g>
                    )
                  })}
                  {ghostGuide ? (
                    <line
                      data-guide-ghost="1"
                      {...guideLineAttrs(ghostGuide.axis, ghostGuide.pos)}
                      stroke="#d946ef"
                      strokeWidth={1 / zoom}
                      strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                      pointerEvents="none"
                    />
                  ) : null}
                </g>
              ) : null}

              {gradientHandles.length === 2 ? (
                <g>
                  <line
                    x1={gradientHandles[0]?.point.x}
                    y1={gradientHandles[0]?.point.y}
                    x2={gradientHandles[1]?.point.x}
                    y2={gradientHandles[1]?.point.y}
                    stroke="#00a0c8"
                    strokeWidth={2 / zoom}
                    pointerEvents="none"
                  />
                  {gradientHandles.map(({ handle, point, color, label }) => (
                    <g key={handle}>
                      {/* biome-ignore lint/a11y/useSemanticElements: uma alça SVG arrastável não pode ser um button HTML dentro do palco. */}
                      <circle
                        data-gradient-handle={handle}
                        cx={point.x}
                        cy={point.y}
                        r={22 / zoom}
                        fill="transparent"
                        role="button"
                        aria-label={label}
                        aria-description={COPY.vector.gradientHandleKeyboard}
                        tabIndex={0}
                        onPointerDown={(event) => startGradientGesture(handle, event)}
                        onKeyDown={(event) => nudgeGradientHandle(handle, event)}
                      />
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r={8 / zoom}
                        fill={color}
                        stroke="#00a0c8"
                        strokeWidth={2 / zoom}
                        pointerEvents="none"
                      />
                    </g>
                  ))}
                </g>
              ) : null}

              {/* Moldura + alças da seleção única. As medidas dividem pelo zoom
                para manter um tamanho CONSTANTE na tela (alça pequena demais
                em zoom baixo era impossível de tocar). */}
              {/* Sem alças com o CONTA-GOTAS (ferramenta ou captura de cor): as
                alças não checam a ferramenta, e tocar numa delas com ele
                começaria um resize/giro em vez de pegar a cor. */}
              {handlesActive && transformSingle && transformSingleBounds ? (
                <g
                  transform={
                    transformSingle.rotation !== 0
                      ? `rotate(${transformSingle.rotation} ${rotationPivotOf(transformSingle).x} ${rotationPivotOf(transformSingle).y})`
                      : undefined
                  }
                >
                  <rect
                    x={transformSingleBounds.x}
                    y={transformSingleBounds.y}
                    width={transformSingleBounds.width}
                    height={transformSingleBounds.height}
                    fill="none"
                    stroke="#00a0c8"
                    strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                    strokeWidth={1.5 / zoom}
                    pointerEvents="none"
                  />
                  {handlesUsable
                    ? HANDLES.map((handle) => (
                        <rect
                          key={handle.id}
                          data-handle={handle.id}
                          x={
                            transformSingleBounds.x +
                            handle.fx * transformSingleBounds.width -
                            7 / zoom
                          }
                          y={
                            transformSingleBounds.y +
                            handle.fy * transformSingleBounds.height -
                            7 / zoom
                          }
                          width={14 / zoom}
                          height={14 / zoom}
                          fill="#ffffff"
                          stroke="#00a0c8"
                          strokeWidth={1.5 / zoom}
                          style={{ cursor: 'pointer' }}
                          onPointerDown={(event) =>
                            handleResizeDown(handle, transformSingleBounds, event)
                          }
                        />
                      ))
                    : null}
                  {/* Alça de girar (acima do topo-centro) */}
                  {handlesUsable ? (
                    <circle
                      data-rotate="1"
                      cx={transformSingleBounds.x + transformSingleBounds.width / 2}
                      cy={transformSingleBounds.y - 22 / zoom}
                      r={8 / zoom}
                      fill="#ffffff"
                      stroke="#00a0c8"
                      strokeWidth={1.5 / zoom}
                      style={{ cursor: 'grab' }}
                      onPointerDown={(event) =>
                        transformPivot && handleRotateDown(transformPivot, event)
                      }
                    />
                  ) : null}
                </g>
              ) : null}
              {/* Modo reshape: nós arrastáveis (sem alças de bbox). */}
              {tool === 'reshape' && single && singleBounds ? (
                <g
                  transform={
                    single.rotation !== 0
                      ? `rotate(${single.rotation} ${rotationPivotOf(single).x} ${rotationPivotOf(single).y})`
                      : undefined
                  }
                >
                  <rect
                    x={singleBounds.x}
                    y={singleBounds.y}
                    width={singleBounds.width}
                    height={singleBounds.height}
                    fill="none"
                    stroke="#00a0c8"
                    strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                    strokeWidth={1 / zoom}
                    pointerEvents="none"
                  />
                  {reshapeNodes.map((node, i) => (
                    <g
                      // biome-ignore lint/suspicious/noArrayIndexKey: o índice É a identidade do nó
                      key={`node-${i}`}
                      style={{ cursor: 'move' }}
                      onPointerDown={(event) => handleNodeDown(i, event)}
                    >
                      <circle
                        data-node-hit={i}
                        cx={node.x}
                        cy={node.y}
                        r={22 / zoom}
                        fill="transparent"
                      />
                      <circle
                        data-node={i}
                        cx={node.x}
                        cy={node.y}
                        r={7 / zoom}
                        // Escolhido = cheio; solto = vazado. É o único jeito de ver
                        // quantos pontos o Delete vai levar.
                        fill={selectedNodes.includes(i) ? '#00a0c8' : '#ffffff'}
                        stroke="#00a0c8"
                        strokeWidth={1.5 / zoom}
                        pointerEvents="none"
                      />
                    </g>
                  ))}
                  {/* ⚠️ Alças DEPOIS das âncoras (ficam por cima e são pegáveis),
                    mas só as que estão longe o bastante do nó para não brigarem
                    com ele pelo toque. Num traço de pincel a Catmull-Rom deixa a
                    alça a uns 4 px do nó: desenhada por cima ela roubaria o
                    arrasto do PONTO, e escondida atrás ela era impossível de
                    pegar. Aproximar o zoom afasta as duas e a alça reaparece. */}
                  {nodePath?.nodes.map((node, i) =>
                    selectedNodes.includes(i) ? (
                      // biome-ignore lint/suspicious/noArrayIndexKey: o índice É a identidade do nó (mesma regra das âncoras)
                      <g key={`alcas-${i}`}>
                        {(['in', 'out'] as const).map((which) => {
                          const handle = node[which]
                          if (!handle) return null
                          const far =
                            Math.hypot(handle.x - node.p.x, handle.y - node.p.y) * zoom >=
                            MIN_HANDLE_GAP
                          if (!far) return null
                          return (
                            <g
                              key={which}
                              style={{ cursor: 'move' }}
                              onPointerDown={(event) => handleBezierDown(i, which, event)}
                            >
                              <line
                                x1={node.p.x}
                                y1={node.p.y}
                                x2={handle.x}
                                y2={handle.y}
                                stroke="#00a0c8"
                                strokeWidth={1 / zoom}
                                pointerEvents="none"
                              />
                              <circle
                                data-handle-hit={which}
                                cx={handle.x}
                                cy={handle.y}
                                r={22 / zoom}
                                fill="transparent"
                              />
                              <circle
                                data-handle={which}
                                cx={handle.x}
                                cy={handle.y}
                                r={5 / zoom}
                                fill="#ffffff"
                                stroke="#00a0c8"
                                strokeWidth={1.5 / zoom}
                                pointerEvents="none"
                              />
                            </g>
                          )
                        })}
                      </g>
                    ) : null,
                  )}
                </g>
              ) : null}
              {/* Seleção múltipla: moldura fina POR forma + a caixa da UNIÃO com
                as 8 alças e a de girar (todas escalam e giram juntas).
                ⚠️ A caixa da união fica ALINHADA AOS EIXOS durante o giro, sem o
                `<g rotate>` que a seleção única usa: os membros podem carregar
                rotações diferentes, e mesmo com uma só a união de caixas não
                giradas, girada como um bloco rígido, NÃO é a caixa da união
                girada — a moldura sairia de cima do desenho. Ela é recalculada
                a cada quadro, então "respira" enquanto as formas orbitam. */}
              {handlesActive && transformShapes.length > 1 ? (
                <>
                  {transformShapes.map((shape) => {
                    const b = shapeBounds(shape)
                    return (
                      <rect
                        key={`sel-${shape.id}`}
                        x={b.x}
                        y={b.y}
                        width={b.width}
                        height={b.height}
                        fill="none"
                        stroke="#00a0c8"
                        strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                        strokeWidth={1 / zoom}
                        pointerEvents="none"
                      />
                    )
                  })}
                  {(() => {
                    const union = boundsUnion(transformShapes.map(shapeBounds))
                    return (
                      <g>
                        <rect
                          x={union.x}
                          y={union.y}
                          width={union.width}
                          height={union.height}
                          fill="none"
                          stroke="#00a0c8"
                          strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                          strokeWidth={1.5 / zoom}
                          pointerEvents="none"
                        />
                        {/* As alças só quando RESPONDEM (`handlesUsable`), como na forma só. */}
                        {handlesUsable
                          ? HANDLES.map((handle) => (
                              <rect
                                key={`multi-${handle.id}`}
                                data-handle={handle.id}
                                x={union.x + handle.fx * union.width - 7 / zoom}
                                y={union.y + handle.fy * union.height - 7 / zoom}
                                width={14 / zoom}
                                height={14 / zoom}
                                fill="#ffffff"
                                stroke="#00a0c8"
                                strokeWidth={1.5 / zoom}
                                style={{ cursor: 'pointer' }}
                                onPointerDown={(event) => handleResizeDown(handle, union, event)}
                              />
                            ))
                          : null}
                        {/* Alça de girar a seleção INTEIRA (mesma da forma só). */}
                        {handlesUsable ? (
                          <circle
                            data-rotate="1"
                            cx={union.x + union.width / 2}
                            cy={union.y - 22 / zoom}
                            r={8 / zoom}
                            fill="#ffffff"
                            stroke="#00a0c8"
                            strokeWidth={1.5 / zoom}
                            style={{ cursor: 'grab' }}
                            onPointerDown={(event) =>
                              transformPivot && handleRotateDown(transformPivot, event)
                            }
                          />
                        ) : null}
                      </g>
                    )
                  })()}
                </>
              ) : null}
              {pivotVisible && transformPivot && transformCenter ? (
                <g>
                  <line
                    x1={transformCenter.x}
                    y1={transformCenter.y}
                    x2={transformPivot.x}
                    y2={transformPivot.y}
                    stroke="#00a0c8"
                    strokeDasharray={`${3 / zoom} ${3 / zoom}`}
                    strokeWidth={1 / zoom}
                    pointerEvents="none"
                  />
                  {/* biome-ignore lint/a11y/useSemanticElements: uma âncora SVG arrastável precisa permanecer dentro do palco. */}
                  <circle
                    data-rotation-pivot=""
                    cx={transformPivot.x}
                    cy={transformPivot.y}
                    r={22 / zoom}
                    fill="transparent"
                    role="button"
                    aria-label={COPY.vector.rotationPivot}
                    aria-description={COPY.vector.rotationPivotKeyboard}
                    tabIndex={0}
                    style={{ cursor: 'move' }}
                    onPointerDown={startPivotGesture}
                    onKeyDown={nudgeRotationPivot}
                  />
                  <circle
                    cx={transformPivot.x}
                    cy={transformPivot.y}
                    r={6 / zoom}
                    fill="#ffffff"
                    stroke="#00a0c8"
                    strokeWidth={2 / zoom}
                    pointerEvents="none"
                  />
                  <line
                    x1={transformPivot.x - 9 / zoom}
                    y1={transformPivot.y}
                    x2={transformPivot.x + 9 / zoom}
                    y2={transformPivot.y}
                    stroke="#00a0c8"
                    strokeWidth={1.5 / zoom}
                    pointerEvents="none"
                  />
                  <line
                    x1={transformPivot.x}
                    y1={transformPivot.y - 9 / zoom}
                    x2={transformPivot.x}
                    y2={transformPivot.y + 9 / zoom}
                    stroke="#00a0c8"
                    strokeWidth={1.5 / zoom}
                    pointerEvents="none"
                  />
                </g>
              ) : null}
              {/* Laço de seleção em andamento */}
              {marquee ? (
                <rect
                  x={marquee.x}
                  y={marquee.y}
                  width={marquee.width}
                  height={marquee.height}
                  fill="#00a0c8"
                  fillOpacity={0.08}
                  stroke="#00a0c8"
                  strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                  strokeWidth={1 / zoom}
                  pointerEvents="none"
                />
              ) : null}
            </svg>
          </div>
        </div>
      </StageRulers>

      {/* Texto: criar num ponto OU reeditar (duplo clique no palco). Vazio
          mantém o botão desabilitado — sem apagar texto sem querer. */}
      <VectorGradientDialog />
      <Dialog
        open={textDialog !== null}
        onClose={() => setTextDialog(null)}
        title={textDialog?.mode === 'edit' ? COPY.vector.editText : COPY.vector.textPrompt}
      >
        <form
          ref={textFormRef}
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            const dialog = textDialog
            const text = normalizeTextContent(textValue.trim())
            if (!dialog || !text) return
            if (dialog.mode === 'edit') {
              commitShapes(
                currentShapes().map((s) =>
                  s.id === dialog.shapeId && s.type === 'text' ? { ...s, text } : s,
                ),
              )
              setTextDialog(null)
              return
            }
            const shapes = currentShapes()
            if (shapes.length >= PINTA_LIMITS.maxShapes) {
              showToast(COPY.vector.shapeLimit)
              setTextDialog(null)
              return
            }
            const shape = makeText(dialog.at, text, style, textAlign, fontFamily)
            commitShapes([...shapes, shape])
            setSelectedIds([shape.id])
            setTool('select')
            setTextDialog(null)
          }}
        >
          {/* Textarea, não input: Enter PULA DE LINHA. Um textarea dentro de
              um form não dispara o submit implícito (só o input de uma linha),
              então basta não amarrar nada ao Enter cru. */}
          <textarea
            autoFocus
            rows={3}
            name="vector-text"
            autoComplete="off"
            maxLength={MAX_TEXT_CHARS}
            value={textValue}
            onChange={(event) => setTextValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault()
                textFormRef.current?.requestSubmit()
              }
            }}
            placeholder={COPY.vector.textPlaceholder}
            aria-label={textDialog?.mode === 'edit' ? COPY.vector.editText : COPY.vector.textPrompt}
            className="min-h-11 resize-y rounded-xl border-2 border-pin-border bg-pin-bg px-4 py-2 text-base outline-none focus:border-pin-accent"
          />
          <p className="text-sm text-pin-muted">{COPY.vector.textMultilineHint}</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setTextDialog(null)}>
              {COPY.gallery.cancel}
            </Button>
            <Button type="submit" variant="primary" disabled={!textValue.trim()}>
              {textDialog?.mode === 'edit' ? COPY.vector.saveText : COPY.vector.add}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}

import type { Vec3 } from '../core/model'
import type { MoldaSceneDocument, Vec2 } from '../scene/document'
import type { ScenePaintInputSample, ScenePaintRgba, ScenePaintTarget } from '../scene/imagePaint'
import type { AffineMatrix } from '../scene/matrix'
import type { SceneComponentSelection } from '../scene/meshComponents'
import type { MeshKnifePoint } from '../scene/meshKnife'
import type { MeshCutPlane } from '../scene/meshPlaneCut'
import type { SceneAnimationPose } from '../scene/sampleAnimation'
import type { SceneSkinPaintSample } from '../scene/skinPaint'
import type { SceneCutPoint } from '../scene/solidCutPoints'
import type { SceneSkinPaintPreview } from '../state/sceneSkinPaintGesture'
import type { CapturedPaintActions } from './CapturedPaintInput'
import type { SceneSection } from './planoDoCorte'
import type { SceneAreaTool } from './SceneAreaSelection'
import type { ScenePreviewGuideState } from './ScenePreviewGuide'
import type { SceneReferenceGuideState } from './SceneReferenceGuide'
import type { SceneSkinWeightTarget } from './SceneSkinWeightOverlay'
import type { SceneDrawIssue } from './sceneRenderResource'
import type { CameraView } from './types'
import type { SceneTurntableStop } from './viewportCamera'

export interface SceneGuideInput {
  rig?: {
    nodeId: string
    enabled: boolean
    plane: MeshCutPlane
    mark(point: Vec3): void
    /** Dica do palco no lugar da dica da montagem de uma peça. */
    hint?: string
  }
  knife?: {
    nodeId: string
    midpoint: boolean
    edgesOnly?: boolean
    closePoint?: { point: MeshKnifePoint; position: Vec3 } | null
    mark(point: MeshKnifePoint): void
    hover(point: MeshKnifePoint | null): void
  }
  pivot?: {
    nodeId: string
    vertical?: boolean
    snapVertex?: boolean
    markVertex?(vertexId: string, point: Vec3): void
    begin(world: Readonly<AffineMatrix>): boolean
    preview(delta: Vec3): boolean
    end(commit: boolean): void
  }
  cut?: {
    nodeId: string
    midpoint: boolean
    mark(point: SceneCutPoint): void
    hover(point: SceneCutPoint | null): void
  }
  plane?: MeshCutPlane
  corners?: readonly Vec3[]
}

/**
 * A aba Pintar no palco. `paint`: tocar na peça escolhida pinta, tocar em outra peça a escolhe e
 * arrastar fora dela gira a câmera. `look`: só olhar, a pintura desligada. `off`: fora da aba.
 */
export type ScenePaintMode = 'off' | 'look' | 'paint'
export type SceneTransformSpace = 'world' | 'local' | 'pivot'
export interface ScenePaintSurfaceScope {
  mode: 'all' | 'selected'
  nodeId: string | null
}

/** O que o toque escolheu além da peça: em Pintar, a face (a superfície da forma ou a da malha). */
export interface SceneSelectDetail {
  faceId?: string
}

export interface SceneViewportPort {
  setPreviewGuide?(guide: ScenePreviewGuideState | null): void
  refreshGuideInput?(input: SceneGuideInput | null): void
  setDocument(document: MoldaSceneDocument): SceneDrawIssue[]
  setSelection(ids: readonly string[]): void
  setIsolation(ids: readonly string[] | null): void
  setView(view: CameraView): void
  setGridVisible?(visible: boolean): void
  /**
   * As casas da mesa nas bordas do chão (letras nas linhas, números nas colunas) para o Explorador
   * e o Construtor. Só na tela: nunca entra nas fotos nem na exportação.
   */
  setGroundLabels?(visible: boolean): void
  /** O molde do host (28/10/2026): a caixa e a frente rosa, só na tela. */
  setMoldeGuide?(guide: { min: Vec3; max: Vec3 } | null): void
  /**
   * O boneco de comparar e a linha do Medir do Construtor (17/12/2026): só na tela, fora do
   * toque, das fotos e da exportação; nunca no documento.
   */
  setReferenceGuide?(guide: SceneReferenceGuideState | null): void
  /** Raio-X: peças semitransparentes só na oficina; o material guardado não muda. */
  setXray?(on: boolean): void
  setMovementStep?(step: number | null): void
  setTransformSpace?(space: SceneTransformSpace): void
  /** Durante Puxar faces, a alça Y acompanha a direção real da face escolhida. */
  setFaceExtrusion?(active: boolean): void
  /** Arrastar a face ou linha escolhida ajusta a prévia do Puxar. */
  setDirectPull?(active: boolean): void
  /** Ferramenta Puxar: as alças de mover puxam e se chamam pelo rótulo dado; `null` desliga. */
  setPullTool?(label: string | null): void
  frame(selectionOnly?: boolean): void
  /**
   * A mesa da Faísca (16/12/2026): câmera ortográfica na diagonal presa numa das quatro paradas
   * (0 a 3, de 90 em 90 graus), sem girar, arrastar ou aproximar, enquadrando a mesa e a criação;
   * sem grade nem eixos, com a mesa e a bandeirinha. `null` volta à câmera de sempre.
   * Com a mesa ligada, `setView('front' | 'right' | 'top')` olha a MESMA mesa reto, ainda presa
   * (o Olhar do Explorador, 17/12/2026), e `setTurntableStop(parada)` volta para a diagonal. Com
   * `setGroundLabels(true)`, as casas da mesa presa (letras e números) aparecem na diagonal e de cima.
   */
  setTurntableStop?(stop: SceneTurntableStop | null, checkered?: boolean): void
  /**
   * As "4 vistas" do Inventor (17/12/2026): a diagonal da mesa e as vistas de frente, de lado e de
   * cima ao vivo no MESMO WebGL (uma câmera por área). O toque escolhe pela área sob o ponteiro;
   * nada se arrasta nelas. Abaixo de 30 quadros por segundo, as três pequenas viram fotos.
   */
  setQuadView?(on: boolean): void
  /**
   * A projeção da diagonal (a mesa presa ou a vista livre): ortográfica por padrão; a "Cônica" do
   * Visionário (18/12/2026) pede a perspectiva. As vistas retas seguem ortográficas. Toque, foto e
   * guias usam a câmera ativa.
   */
  setProjection?(projection: 'perspective' | 'orthographic'): void
  /**
   * O Corte do Visionário (18/12/2026, "Corte aberto"): um plano no eixo `x`, `y` ou `z` que corta
   * o modelo SÓ NA TELA, para ver dentro (`t` de 0 a 1 = onde o plano passa, do começo ao fim do
   * modelo no eixo; `invertido` troca o lado que fica; ver `planoDoCorte`). O lado de dentro das
   * peças aparece num tom escuro. Guias, Guardiã, cotas e pivô não são cortados; o toque ignora o
   * lado cortado; a foto sai inteira; o documento e o .glb nunca mudam. Só o palco principal corta
   * (as 4 vistas não). `null` tira o corte.
   */
  setSection?(corte: SceneSection | null): void
  zoom?(factor: number): void
  ensureVisible?(ids: readonly string[]): void
  setTransformTool(tool: SceneTransformTool): void
  setAreaTool(tool: SceneAreaTool, through: boolean): void
  setComponentSelection(selection: SceneComponentSelection | null): void
  setPaintTarget(target: ScenePaintTarget | null): void
  setPaintScope?(scope: ScenePaintSurfaceScope | null): void
  setPaintGuides?(settings: import('./ScenePaintGuides').ScenePaintGuideSettings | null): void
  /** Opcional: sem ele, o palco deduz a pintura do alvo, como antes. */
  setPaintMode?(mode: ScenePaintMode): void
  /** Espelho de pintura: cada toque pinta também o ponto refletido no meio, na mesma peça. */
  setPaintMirror?(enabled: boolean): void
  setImageFrame(imageId: string, frame: number | null): void
  setPose(pose: SceneAnimationPose | null): void
  setAnimationEditing(enabled: boolean): void
  setSupportGuides(enabled: boolean): void
  setSkinWeightTarget(target: SceneSkinWeightTarget | null): void
  setSkinPaintEnabled(enabled: boolean, radius?: number): void
  setSkinPaintPreview(preview: SceneSkinPaintPreview | null): void
  cancelGesture(): void
  /** Foto da criação guardada; `null` quando não há o que fotografar ou o palco não pode. */
  renderThumb(): string | null
  /** Clean photograph of the saved geometry. Session-only PNG; never a gallery stamp. */
  /** `elevation` é a altura do olhar (padrão 0.5); 0 olha de frente e um valor alto, de cima. */
  captureImage?(size: number, angle: number, elevation?: number): string | null
  dispose(): void
}

export interface SceneViewportCallbacks {
  guideInput?(): SceneGuideInput | null
  guidePoint?(point: Vec3): void
  sampleInk?(color: ScenePaintRgba): void
  samplingInk?(): boolean
  hover?(id: string | null): void
  hoverEnabled?(): boolean
  select(id: string | null, additive: boolean, detail?: SceneSelectDetail): void
  contextLost(lost: boolean): void
  transform?: SceneTransformActions
  paint?: ScenePaintActions
  skinPaint?: SceneSkinPaintActions
  selectMany?(ids: readonly string[], additive: boolean): void
  areaChanged?(points: readonly Vec2[]): void
  selectComponent?(id: string | null, additive: boolean): void
  selectComponents?(ids: readonly string[], additive: boolean): void
}

export type SceneTransformTool = 'select' | 'move' | 'rotate' | 'scale'
export type ScenePaintActions = CapturedPaintActions<ScenePaintInputSample>
export type SceneSkinPaintActions = CapturedPaintActions<SceneSkinPaintSample>
/** `pull`: the drag started on the chosen face or line, so it extrudes instead of moving. */
export type SceneTransformIntent = 'pull'

export interface SceneTransformActions {
  begin(intent?: SceneTransformIntent): boolean
  preview(delta: AffineMatrix): boolean
  end(commit: boolean): void
}

export type SceneViewportFactory = (
  canvas: HTMLCanvasElement,
  callbacks: SceneViewportCallbacks,
  reducedMotion: boolean,
) => SceneViewportPort

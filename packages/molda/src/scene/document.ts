/**
 * Unreleased model domain. Not accepted by the public reader/writer yet.
 * Geometry lives in node-local coordinates; atlas, mirrors and GPU buffers are derived.
 */
import type { ArquitetoWork } from '@sistemazero/core/creations/arquiteto-work'
import type { InventorWork } from '@sistemazero/core/creations/inventor-work'
import type { NamedVersion } from '@sistemazero/core/creations/named-versions'
import type { VisionarioWork } from '@sistemazero/core/creations/visionario-work'
import type { PaintTextureDensity, TexelsPerUnit } from '../core/limits'
import type {
  MoldaAssetBase,
  MoldaPaletteFields,
  MoldaSnap,
  ShapeFaceId,
  Vec3,
} from '../core/model'
import type { SceneAlphaMask } from './alphaMask'
import type { SceneAnimationClip } from './animation'
import type { SceneBendLimit } from './bendLimit'
import type { SceneNode } from './graph'
import type { SceneSkinBinding } from './skin'

export type Vec2 = [number, number]
export interface SceneUvTransform {
  origin: Vec2
  u: Vec2
  v: Vec2
}

interface ModelNodeBase extends SceneNode {
  name: string
  hidden: boolean
  locked: boolean
  /** Authoring point in geometry-local coordinates. Absent retains the legacy node origin.
   * This is not another scene transform and never changes existing animation or skin binds. */
  pivot?: Vec3
  /** Unit direction of the authoring pivot's Y axis in geometry-local coordinates. */
  pivotAxis?: Vec3
  /**
   * "Contato só no corpo" do Inventor (17/12/2026, formato 4): a peça aparece no jogo, mas a caixa
   * de contato não conta com ela (as hélices de um drone). Só `true`; ausente = conta. Entra na
   * impressão do conteúdo (muda o jogo) e sai no GLB como `extras.szSemContato` do nó.
   */
  noContact?: true
}

export type ModelSceneNode = ModelNodeBase &
  (
    | {
        kind: 'mesh'
        geometryId: string
        materialId: string
        expressionFace?: import('../model/expressions').SavedFace
      }
    | { kind: 'group' | 'locator'; bendLimit?: SceneBendLimit }
  )

export interface SceneMeshFace {
  /** UV belongs to each corner, not to a shared vertex; seams can be represented exactly. */
  corners: Array<{ vertexId: string; uv: Vec2 }>
  /** Absent means the node's default material. */
  materialId?: string
}

export interface SceneMeshGeometry {
  id: string
  kind: 'mesh'
  vertices: Record<string, Vec3>
  faces: Record<string, SceneMeshFace>
  looseEdges: Array<[string, string]>
  symmetry?: SceneMeshSymmetry
}

/** Materialized result + stable source/result identities, with a fixed local plane. */
export interface SceneMeshSymmetry {
  version: 1
  axis: 0 | 1 | 2
  center: number
  vertices: Record<string, string>
  faces: Record<string, string>
}

interface ScenePrimitiveBase {
  id: string
  from: Vec3
  to: Vec3
  surfaces: Partial<Record<ShapeFaceId, { materialId?: string; uv: SceneUvTransform }>>
}

/** Omitted detail preserves the original native/legacy tessellation exactly. */
export type ScenePrimitiveGeometry = ScenePrimitiveBase &
  (
    | { kind: 'box' }
    | { kind: 'wedge' }
    | { kind: 'cylinder'; tessellation?: { around: number } }
    | { kind: 'cone'; tessellation?: { around: number } }
    | { kind: 'sphere'; tessellation?: { around: number; down: number } }
    | { kind: 'torus'; tessellation?: { around: number; down: number } }
  )
export type SceneCurvedPrimitive = Extract<
  ScenePrimitiveGeometry,
  { kind: 'cylinder' | 'cone' | 'sphere' | 'torus' }
>

/** Authorial polyline; closed paths reuse the first ring, without duplicate control points. */
export interface ScenePathGeometry {
  id: string
  kind: 'path'
  points: Array<{ id: string; position: Vec3 }>
  radius: number
  around: number
  endCaps: boolean
  closed?: boolean
  surfaces: ScenePrimitiveGeometry['surfaces']
}

export type SceneGeometry = SceneMeshGeometry | ScenePrimitiveGeometry | ScenePathGeometry

export interface SceneMaterial {
  id: string
  name: string
  /** Palette binding stays editable after migrating; zero paint reveals this base. */
  baseColor:
    | { kind: 'palette'; index: number }
    | { kind: 'rgba'; value: [number, number, number, number] }
  colorImageId?: string
  /** Surface data uses the same UVs, RGBA source bytes and no sRGB transfer function. */
  normalImageId?: string
  roughnessImageId?: string
  metalnessImageId?: string
  normalStrength?: number
  normalFlipY?: boolean
  /** Absent preserves automatic blending; present cuts holes without altering paint. */
  alphaMask?: SceneAlphaMask
  roughness: number
  metalness: number
  doubleSided: boolean
}

export interface SceneImageLayer {
  id: string
  name: string
  visible: boolean
  opacity: number
  /** One authorial pixel source. Indexed zero is transparent over the material base. */
  pixels: Uint8Array
}

export interface SceneImage {
  id: string
  name: string
  width: number
  height: number
  encoding: 'indexed' | 'rgba'
  /** Pixel density selected when this piece's UV template was generated. */
  texelsPerUnit?: PaintTextureDensity
  /** Bottom to top. Composite/atlas are derived and must not be persisted as a second source. */
  layers: SceneImageLayer[]
  flipbook?: SceneImageFlipbook
}

/** Uniform grid, ordered from the visible top-left; sequence may repeat or reorder cells. */
export interface SceneImageFlipbook {
  frameWidth: number
  frameHeight: number
  frames: number[]
  fps: number
  loop: boolean
}

/** Mirror output retains its identity without storing a second editable geometry/transform. */
export interface SceneMirror {
  id: string
  name: string
  sourceId: string
  axis: 'x' | 'y' | 'z'
  offset: number
}

export interface MoldaSceneDocument extends MoldaAssetBase, MoldaPaletteFields, InventorWork {
  /**
   * 2 = a cena de sempre. 3 = a cena com `versions` (Construtor, 17/12/2026): o leitor devolve 3 se,
   * e só se, há versões; o gravador (`sceneToJson`) só escreve 3 com `CONSTRUTOR_FORMATO.grava`.
   * 4 = a cena com o trabalho do Inventor (17/12/2026): `plan`, `testLog`, `credits` e `checks` no
   * topo e a marca `noContact` nas peças; o leitor devolve 4 se, e só se, há algum deles; o gravador
   * só escreve 4 com `INVENTOR_FORMATO.grava` (`scene/inventorFormat.ts`).
   * 5 = a cena com o trabalho do Arquiteto (17/12/2026): o campo `arquiteto` no topo; o leitor
   * devolve 5 se, e só se, há o campo; o gravador só escreve 5 com `ARQUITETO_FORMATO.grava`
   * (`scene/arquitetoFormat.ts`). As versões nunca guardam o trabalho do Arquiteto.
   * 6 = a cena com o trabalho do Visionário (18/12/2026): o campo `visionario` no topo (ao lado do
   * `arquiteto`); o leitor devolve 6 se, e só se, há o campo; o gravador só escreve 6 com
   * `VISIONARIO_FORMATO.grava` (`scene/visionarioFormat.ts`). As versões nunca o guardam.
   * ⚠️ Os resumos, o inventário e o armazenamento continuam marcando a GERAÇÃO com 2.
   */
  formatVersion: 2 | 3 | 4 | 5 | 6
  kind: 'model'
  settings: { texelsPerUnit: TexelsPerUnit; snap: MoldaSnap; mirrorX: boolean }
  nodes: ModelSceneNode[]
  geometries: SceneGeometry[]
  materials: SceneMaterial[]
  images: SceneImage[]
  mirrors: SceneMirror[]
  /** Absent on existing v2 creations; playback time and active clip belong to the session. */
  animations?: SceneAnimationClip[]
  /** Internal skin contract. Joints reuse scene nodes and the existing timeline. */
  skins?: SceneSkinBinding[]
  /**
   * Versões nomeadas do Construtor (proposta de 17/12/2026), dentro do documento. Formato novo:
   * o leitor aceita a partir do `formatVersion` 3; só grava com `CONSTRUTOR_FORMATO.grava`.
   */
  versions?: MoldaSceneVersion[]
  // `plan`, `testLog`, `credits` e `checks` (o trabalho do Inventor, `InventorWork` do núcleo):
  // dentro do documento a partir do `formatVersion` 4, saneados pelo núcleo e fora da impressão.
  /**
   * O trabalho do Arquiteto (`ArquitetoWork` do núcleo: critérios, decisões, pendências,
   * referências, cores com nome, relações e previsões), só no `formatVersion` 5. Saneado pelo
   * núcleo, fora da impressão do conteúdo, do GLB e dos retratos das versões.
   */
  arquiteto?: ArquitetoWork
  /**
   * O trabalho do Visionário (`VisionarioWork` do núcleo: Proposta, marcos, testes com pessoas,
   * licenças, limites, fase, a escala em metros por bloco e as cotas), só no `formatVersion` 6.
   * Saneado pelo núcleo, fora da impressão do conteúdo, do GLB e dos retratos das versões.
   */
  visionario?: VisionarioWork
}

/**
 * O retrato que uma versão guarda: a cena, sem as próprias versões. Leva a paleta e a grade junto
 * (os materiais e as pinturas apontam para índices da paleta): cada retrato é conferido como um
 * documento inteiro, e voltar a ele não depende da paleta de agora.
 */
export type MoldaSceneVersionSnapshot = Pick<
  MoldaSceneDocument,
  | 'settings'
  | 'paletteId'
  | 'customPalette'
  | 'extraColors'
  | 'nodes'
  | 'geometries'
  | 'materials'
  | 'images'
  | 'mirrors'
  | 'animations'
  | 'skins'
>

export type MoldaSceneVersion = NamedVersion<MoldaSceneVersionSnapshot>

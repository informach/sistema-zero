/**
 * As contas do Molda do Explorador (17/12/2026, prancha 3 do canvas do Explorador) que não
 * dependem de tela: as casas da mesa presa ("Onde está"), os passos do Tamanho e as miniaturas
 * do "Ver de 3 jeitos" (o desenho 2D dos limites das peças, sem GPU). Puro.
 */
import type { ExploradorApoio, FaiscaPieceId } from '../../../../core/faiscaSceneCopy'
import type { Bounds } from '../../../../model/transform'
import { sceneBounds } from '../../../../scene/bounds'
import { casasDaPecaNaMesaPresa } from '../../../../scene/casasDaMesa'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { indexSceneDocument } from '../../../../scene/documentIndex'
import { SCENE_STACK_STEP, scenePieceBounds, sceneRestingPlace } from '../../../../scene/placement'
import { turntableTable } from '../../../../viewport/viewportCamera'
import { EXPLORADOR_PIECES, faiscaPieceOf, faiscaSwatchOf } from './faiscaScene'

/** De onde olhar: a mesa presa na diagonal ou uma das três vistas retas. */
export type ExploradorView = 'mesa' | 'front' | 'right' | 'top'
export const EXPLORADOR_VIEWS: readonly ExploradorView[] = ['mesa', 'front', 'right', 'top']

/** Os três jeitos de mexer na peça escolhida. */
export type ExploradorJeito = 'mover' | 'tamanho' | 'girar'
export const EXPLORADOR_JEITOS: readonly ExploradorJeito[] = ['mover', 'tamanho', 'girar']

/** A meia-largura da mesa presa, a mesma conta do palco (`turntableTable` dos limites visíveis). */
export function exploradorMesaHalf(document: MoldaSceneDocument): number {
  const index = indexSceneDocument(document)
  return turntableTable(sceneBounds(index, { includeHidden: false, includeLocators: true })).half
}

export interface ExploradorOnde {
  piece: FaiscaPieceId | null
  casas: { de: string; ate: string }
  apoio: ExploradorApoio
  bounds: Bounds
}

/**
 * Onde a escolha está: as casas da mesa presa que o contorno dela cobre, a peça (pela forma) e o
 * apoio (o chão ou as peças logo embaixo). `null` sem nada para medir.
 */
export function exploradorOnde(
  document: MoldaSceneDocument,
  ids: readonly string[],
): ExploradorOnde | null {
  if (!ids.length) return null
  let place: ReturnType<typeof sceneRestingPlace>
  try {
    place = sceneRestingPlace(document, ids)
  } catch {
    return null
  }
  if (!place) return null
  const apoio: ExploradorApoio = place.supports.length
    ? {
        kind: 'em-cima',
        of: place.supports.map((id) => faiscaPieceOf(document, id, EXPLORADOR_PIECES)),
      }
    : place.ground
      ? { kind: 'chao' }
      : { kind: 'ar' }
  return {
    piece: ids.length === 1 ? faiscaPieceOf(document, ids[0], EXPLORADOR_PIECES) : null,
    casas: casasDaPecaNaMesaPresa(place.bounds, exploradorMesaHalf(document)),
    apoio,
    bounds: place.bounds,
  }
}

/** A direção do "comprimento": o eixo do chão em que a peça é mais longa (x no empate). */
export function exploradorLengthAxis(bounds: Bounds): 0 | 2 {
  return bounds.max[0] - bounds.min[0] >= bounds.max[2] - bounds.min[2] - 1e-6 ? 0 : 2
}

/**
 * Mais comprida: uma casa a mais (como a prancha do canvas). Peça menor que uma casa cresce
 * ×1,25 até chegar nela.
 */
export function exploradorLonger(size: number): number {
  return size >= SCENE_STACK_STEP - 1e-6 ? size + SCENE_STACK_STEP : size * 1.25
}

/** Mais curta: uma casa a menos enquanto sobra pelo menos uma; abaixo disso, ÷1,25. */
export function exploradorShorter(size: number): number {
  return size >= 2 * SCENE_STACK_STEP - 1e-6 ? size - SCENE_STACK_STEP : size / 1.25
}

/** Mais grossa e mais fina (a altura): ×1,25 e ÷1,25, com a base no lugar. */
export const EXPLORADOR_THICK_STEP = 1.25

export type ExploradorThumbView = 'front' | 'right' | 'top'
export const EXPLORADOR_THUMB_VIEWS: readonly ExploradorThumbView[] = ['front', 'right', 'top']

export interface ExploradorThumbShape {
  id: string
  kind: 'rect' | 'ellipse'
  x: number
  y: number
  w: number
  h: number
  color: string
}

export interface ExploradorThumb {
  view: ExploradorThumbView
  width: number
  height: number
  /** A linha do chão (de frente e de lado); `null` de cima. */
  ground: { x1: number; x2: number; y: number } | null
  /** O tampo da mesa visto de cima; `null` de frente e de lado. */
  table: { x: number; y: number; w: number; h: number } | null
  shapes: ExploradorThumbShape[]
}

const round = (value: number) => Math.round(value * 100) / 100 || 0

/**
 * As três miniaturas do "Ver de 3 jeitos" a partir dos limites de verdade de cada peça, como as
 * vistas retas do palco: de frente (x para a direita, a altura para cima, quem está mais perto de
 * quem olha por cima), de lado (a vista `right`: −z para a direita) e de cima (x para a direita e
 * z para baixo, a mais alta por cima). A bola vira círculo; o resto, o retângulo dos limites. A
 * escala é a mesma nas duas direções e a mesa inteira cabe.
 */
export function exploradorThumbnails(
  document: MoldaSceneDocument,
  width = 120,
  height = 80,
): ExploradorThumb[] {
  const pad = 6
  const half = exploradorMesaHalf(document)
  const pieces = scenePieceBounds(document).map(({ id, bounds }) => {
    const node = document.nodes.find((entry) => entry.id === id)
    const geometry =
      node?.kind === 'mesh'
        ? document.geometries.find((entry) => entry.id === node.geometryId)
        : undefined
    return {
      id,
      bounds,
      ball: geometry?.kind === 'sphere',
      color: faiscaSwatchOf(document, id) ?? '#C4D5EA',
    }
  })
  return EXPLORADOR_THUMB_VIEWS.map((view): ExploradorThumb => {
    // u = a direção da tela para a direita; v = para cima (frente/lado) ou para baixo (cima).
    const uOf = (b: Bounds): [number, number] =>
      view === 'right' ? [-b.max[2], -b.min[2]] : [b.min[0], b.max[0]]
    const vOf = (b: Bounds): [number, number] =>
      view === 'top' ? [b.min[2], b.max[2]] : [b.min[1], b.max[1]]
    let uMin = -half
    let uMax = half
    let vMin = view === 'top' ? -half : 0
    let vMax = view === 'top' ? half : SCENE_STACK_STEP
    for (const { bounds } of pieces) {
      const [u0, u1] = uOf(bounds)
      const [v0, v1] = vOf(bounds)
      uMin = Math.min(uMin, u0)
      uMax = Math.max(uMax, u1)
      vMin = Math.min(vMin, v0)
      vMax = Math.max(vMax, v1)
    }
    const scale = Math.min((width - 2 * pad) / (uMax - uMin), (height - 2 * pad) / (vMax - vMin))
    const left = (width - (uMax - uMin) * scale) / 2
    const X = (u: number) => left + (u - uMin) * scale
    // De cima o z cresce para baixo e a mesa fica no meio; de frente e de lado, o chão embaixo.
    const top = (height - (vMax - vMin) * scale) / 2
    const Y = (v: number) =>
      view === 'top' ? top + (v - vMin) * scale : height - pad - (v - vMin) * scale
    const order = [...pieces].sort((a, b) =>
      view === 'front'
        ? a.bounds.min[2] + a.bounds.max[2] - b.bounds.min[2] - b.bounds.max[2]
        : view === 'right'
          ? a.bounds.min[0] + a.bounds.max[0] - b.bounds.min[0] - b.bounds.max[0]
          : a.bounds.max[1] - b.bounds.max[1],
    )
    const shapes = order.map(({ id, bounds, ball, color }): ExploradorThumbShape => {
      const [u0, u1] = uOf(bounds)
      const [v0, v1] = vOf(bounds)
      return {
        id,
        kind: ball ? 'ellipse' : 'rect',
        x: round(X(u0)),
        y: round(view === 'top' ? Y(v0) : Y(v1)),
        w: round((u1 - u0) * scale),
        h: round((v1 - v0) * scale),
        color,
      }
    })
    return {
      view,
      width,
      height,
      ground: view === 'top' ? null : { x1: round(X(-half)), x2: round(X(half)), y: round(Y(0)) },
      table:
        view === 'top'
          ? {
              x: round(X(-half)),
              y: round(Y(-half)),
              w: round(2 * half * scale),
              h: round(2 * half * scale),
            }
          : null,
      shapes,
    }
  })
}

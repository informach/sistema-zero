import type { Vec3 } from '../core/model'
import type { Bounds } from '../model/transform'
import { sceneBounds } from './bounds'
import { finishSceneCommand, requireEditableScene, sceneCommandSelection } from './commandContext'
import {
  addSceneShape,
  duplicateSceneNodes,
  type SceneIdFactory,
  type SceneShapeKind,
  transformSceneNodes,
} from './commands'
import type { MoldaSceneDocument } from './document'
import { indexSceneDocument } from './documentIndex'
import { evaluateSceneNodeFlags } from './evaluate'
import { reparentPreservingWorld } from './graph'
import { identityMatrix, transformPoint } from './matrix'
import { sceneGeometryMesh } from './parametricGeometry'
import { requireScene } from './validation'

/** Infer only an unambiguous destination; the UI displays it before the author adds anything. */
export function sceneInsertionParent(
  document: MoldaSceneDocument,
  ids: readonly string[],
): string | null {
  const nodes = new Map(document.nodes.map((node) => [node.id, node]))
  if (ids.length) {
    const parents = new Set(
      ids.map((id) => {
        const node = nodes.get(id)
        if (node?.kind === 'group') return node.id
        const parent = node?.parentId ? nodes.get(node.parentId) : null
        return parent?.kind === 'group' ? parent.id : null
      }),
    )
    return parents.size === 1 ? [...parents][0]! : null
  }
  const roots = document.nodes.filter((node) => node.parentId === null)
  return roots.length === 1 && roots[0]!.kind === 'group' ? roots[0]!.id : null
}

function offset(document: MoldaSceneDocument, ids: readonly string[], delta: Vec3) {
  const matrix = identityMatrix()
  matrix[12] = delta[0]
  matrix[13] = delta[1]
  matrix[14] = delta[2]
  return transformSceneNodes(document, ids, matrix)
}

function moved(bounds: Bounds, delta: Vec3): Bounds {
  return {
    min: bounds.min.map((value, axis) => value + delta[axis]!) as Vec3,
    max: bounds.max.map((value, axis) => value + delta[axis]!) as Vec3,
  }
}

function intersects(a: Bounds, b: Bounds) {
  return [0, 1, 2].every((axis) => {
    if (a.min[axis] === a.max[axis])
      return a.min[axis]! >= b.min[axis]! && a.min[axis]! <= b.max[axis]!
    if (b.min[axis] === b.max[axis])
      return b.min[axis]! >= a.min[axis]! && b.min[axis]! <= a.max[axis]!
    return a.min[axis]! < b.max[axis]! && a.max[axis]! > b.min[axis]!
  })
}

/** Try nearby cardinal placements, then the free edge of the entire visible creation. */
function beside(
  document: MoldaSceneDocument,
  created: readonly string[],
  reference: readonly string[],
) {
  const selected = sceneCommandSelection(document, created)
  const own = sceneBounds(selected.index, { nodeIds: selected.covered, includeMirrors: false })
  if (!own) return document
  const others = new Set(
    document.nodes.filter((node) => !selected.covered.has(node.id)).map((node) => node.id),
  )
  const all = sceneBounds(selected.index, { nodeIds: others, includeHidden: false })
  if (!all) return document
  const near =
    sceneBounds(selected.index, {
      nodeIds: sceneCommandSelection(document, reference).covered,
      includeHidden: false,
    }) ?? all
  const gap = Math.max(0.25, (own.max[0] - own.min[0]) * 0.1)
  const obstacles = [...others].flatMap((id) => {
    const bounds = sceneBounds(selected.index, { nodeIds: new Set([id]), includeHidden: false })
    return bounds ? [bounds] : []
  })
  // "Ao lado" é ao lado DE VERDADE: a peça nova fica na mesma altura da base da referência e
  // centrada no outro eixo do chão. Antes só um eixo andava, e uma forma acrescentada ao lado de
  // uma peça erguida e afastada nascia no chão, longe dela.
  const center = (bounds: Bounds, axis: 0 | 2) => (bounds.min[axis] + bounds.max[axis]) / 2
  const base = (target: Bounds) => target.min[1] - own.min[1]
  const alongX = (target: Bounds, x: number): Vec3 => [
    x,
    base(target),
    center(target, 2) - center(own, 2),
  ]
  const alongZ = (target: Bounds, z: number): Vec3 => [
    center(target, 0) - center(own, 0),
    base(target),
    z,
  ]
  const candidates: Vec3[] = [
    alongX(near, near.max[0] + gap - own.min[0]),
    alongX(near, near.min[0] - gap - own.max[0]),
    alongZ(near, near.max[2] + gap - own.min[2]),
    alongZ(near, near.min[2] - gap - own.max[2]),
    alongX(all, all.max[0] + gap - own.min[0]),
  ]
  const delta = candidates.find(
    (candidate) => !obstacles.some((bounds) => intersects(moved(own, candidate), bounds)),
  )
  requireScene(delta, 'position', 'Não há espaço aqui. Escolha outro lugar para a peça.')
  return offset(document, created, delta)
}

export function addScenePrimitiveNear(
  document: MoldaSceneDocument,
  kind: SceneShapeKind,
  name: string,
  ids: readonly string[],
  nextId?: SceneIdFactory,
  destination?: string | null,
): MoldaSceneDocument {
  const parentId = destination === undefined ? sceneInsertionParent(document, ids) : destination
  requireScene(
    parentId === null ||
      document.nodes.some((node) => node.id === parentId && node.kind === 'group'),
    'parentId',
    'Escolha um conjunto que existe neste modelo.',
  )
  if (parentId) {
    const flags = evaluateSceneNodeFlags(indexSceneDocument(document).scene).get(parentId)
    requireScene(
      !flags?.locked && !flags?.hidden,
      'parentId',
      'Mostre e destrave o conjunto antes de adicionar uma peça.',
    )
  }
  let next = addSceneShape(document, kind, name, nextId)
  const created = next.nodes.at(-1)!.id
  next = beside(next, [created], ids)
  if (parentId) {
    // This is a new node, intentionally inheriting its destination's animation. Existing
    // animated nodes still go through the stricter reparentSceneNodes command.
    next = finishSceneCommand({
      ...next,
      nodes: [...reparentPreservingWorld(next.nodes, [created], parentId)],
    })
  }
  return next
}

export function duplicateSceneNodesNearby(
  document: MoldaSceneDocument,
  ids: readonly string[],
  nextId?: SceneIdFactory,
) {
  const next = duplicateSceneNodes(document, ids, nextId)
  if (next === document) return document
  const old = new Set(document.nodes.map((node) => node.id))
  const created = next.nodes.filter((node) => !old.has(node.id)).map((node) => node.id)
  const names = new Set(document.nodes.map((node) => node.name))
  const nodes = next.nodes.map((node) => {
    if (old.has(node.id)) return node
    const stem = node.name.slice(0, 35)
    let name = `${stem} (cópia)`,
      number = 2
    while (names.has(name)) name = `${stem} (cópia ${number++})`
    names.add(name)
    return { ...node, name }
  })
  return beside({ ...next, nodes }, created, ids)
}

export function placeSceneNodesOnGround(document: MoldaSceneDocument, ids: readonly string[]) {
  const selected = sceneCommandSelection(document, ids)
  requireEditableScene(selected)
  const bounds = sceneBounds(selected.index, { nodeIds: selected.covered, includeMirrors: false })
  requireScene(bounds, 'selection', 'Escolha uma peça para colocar no chão.')
  return offset(document, ids, [0, -bounds.min[1], 0])
}

export function placeSceneNodesOnSupport(
  document: MoldaSceneDocument,
  ids: readonly string[],
  supportId: string,
) {
  const selected = sceneCommandSelection(document, ids)
  requireEditableScene(selected)
  requireScene(!selected.covered.has(supportId), 'support', 'Escolha outra peça como apoio.')
  const support = selected.index.scene.nodes.get(supportId)
  const geometry =
    support?.kind === 'mesh' ? selected.index.geometries.get(support.geometryId) : null
  const world = selected.index.scene.worldMatrices.get(supportId)
  const flags = evaluateSceneNodeFlags(selected.index.scene).get(supportId)
  requireScene(
    geometry &&
      (geometry.kind === 'box' || geometry.kind === 'cylinder') &&
      world &&
      !flags?.hidden,
    'support',
    'Escolha o topo plano de uma caixa ou cilindro. Para outros apoios, use Mover.',
  )
  // O topo é reto quando um eixo da peça fica de pé e os outros dois deitados. Na caixa vale
  // qualquer eixo (deitada de lado ela continua com o topo plano); no cilindro, só o da altura,
  // de pé ou de ponta-cabeça (a tampa é a única face plana dele).
  const flat = (axis: 0 | 1 | 2) =>
    ([0, 1, 2] as const).every((other) =>
      other === axis
        ? Math.abs(world[other * 4 + 1]!) > 1e-8
        : Math.abs(world[other * 4 + 1]!) < 1e-8,
    )
  requireScene(
    geometry.kind === 'box' ? flat(0) || flat(1) || flat(2) : flat(1),
    'support',
    'Esse apoio está inclinado. Use um apoio com o topo reto.',
  )
  const own = sceneBounds(selected.index, { nodeIds: selected.covered, includeMirrors: false })
  const target = sceneBounds(selected.index, {
    nodeIds: new Set([supportId]),
    includeMirrors: false,
  })
  requireScene(own && target, 'selection', 'Escolha uma peça e um apoio visíveis.')
  return offset(document, ids, [
    (target.min[0] + target.max[0] - own.min[0] - own.max[0]) / 2,
    target.max[1] - own.min[1],
    (target.min[2] + target.max[2] - own.min[2] - own.max[2]) / 2,
  ])
}

/**
 * A Faísca (16/12/2026) monta em BLOCOS: uma casa da mesa tem o tamanho da forma nova (2 da grade),
 * e as setas, o arrasto e o lugar livre no chão andam de casa em casa.
 */
export const SCENE_STACK_STEP = 2

/**
 * O telhado da Faísca é o cone de quatro lados girado 45° em Y: uma pirâmide com a base do mesmo
 * tamanho do bloco (2 × 2). Sem primitiva nova e sem mudar o arquivo: no documento ele é um `cone`
 * com `tessellation.around = 4`, a base esticada a √2 em X e Z (os cantos do quadrado caem em ±1
 * depois do giro) e a rotação de 45° no nó.
 */
export const SCENE_ROOF = {
  around: 4,
  halfWidth: Math.SQRT2,
  /** Quaternion de 45° em Y (x, y, z, w). */
  rotation: [0, Math.sin(Math.PI / 8), 0, Math.cos(Math.PI / 8)] as [
    number,
    number,
    number,
    number,
  ],
} as const

type SceneIndex = ReturnType<typeof indexSceneDocument>

/**
 * Os limites de VERDADE das peças, para pousar e assentar. O `sceneBounds` mede as formas pela
 * caixa `from/to` girada, e o telhado (a base esticada a √2 e girada 45°) sairia com ±2 em X/Z
 * em vez da base real de ±1, deixando um vão esquisito ao lado dele. Aqui o cone de quatro lados
 * é medido pelos próprios pontos no mundo; o resto segue o `sceneBounds`.
 */
function trueBounds(index: SceneIndex, ids: ReadonlySet<string>): Bounds | null {
  const flags = evaluateSceneNodeFlags(index.scene)
  const generic = new Set<string>()
  const min: Vec3 = [Infinity, Infinity, Infinity]
  const max: Vec3 = [-Infinity, -Infinity, -Infinity]
  let found = false
  const grow = (point: readonly number[]) => {
    for (const axis of [0, 1, 2] as const) {
      min[axis] = Math.min(min[axis], point[axis]!)
      max[axis] = Math.max(max[axis], point[axis]!)
    }
    found = true
  }
  for (const id of ids) {
    const node = index.scene.nodes.get(id)
    const geometry = node?.kind === 'mesh' ? index.geometries.get(node.geometryId) : undefined
    const world = index.scene.worldMatrices.get(id)
    if (
      geometry?.kind === 'cone' &&
      geometry.tessellation?.around === SCENE_ROOF.around &&
      world &&
      !flags.get(id)?.hidden
    ) {
      for (const point of Object.values(sceneGeometryMesh(geometry).vertices))
        grow(transformPoint(world, point))
    } else generic.add(id)
  }
  const rest = generic.size
    ? sceneBounds(index, { nodeIds: generic, includeHidden: false, includeMirrors: false })
    : null
  if (rest) {
    grow(rest.min)
    grow(rest.max)
  }
  return found ? { min, max } : null
}

/** Os outros apoios possíveis: cada peça visível fora de `exclude`, com os limites de verdade. */
function supportsOf(index: SceneIndex, exclude: ReadonlySet<string>): Bounds[] {
  const flags = evaluateSceneNodeFlags(index.scene)
  const out: Bounds[] = []
  for (const node of index.scene.nodes.values()) {
    if (node.kind !== 'mesh' || exclude.has(node.id) || flags.get(node.id)?.hidden) continue
    const bounds = trueBounds(index, new Set([node.id]))
    if (bounds) out.push(bounds)
  }
  return out
}

const SETTLE_EPSILON = 1e-9

/**
 * Onde a base de uma peça assenta (16/12/2026, "nada flutua" da Faísca): olhando de baixo para cima
 * as peças que ficam sob a pegada dela, sobe enquanto a coluna da peça encostaria nelas. Sem nada
 * embaixo, o chão (0); empurrada para dentro de outra, ela sobe e fica em cima. Peças inteiras
 * acima da coluna (a cabeça em cima de um corpo) não puxam a peça para cima.
 */
function restingHeight(own: Bounds, supports: readonly Bounds[]): number {
  const height = own.max[1] - own.min[1]
  const under = supports
    .filter(
      (other) =>
        other.min[0] < own.max[0] - SETTLE_EPSILON &&
        other.max[0] > own.min[0] + SETTLE_EPSILON &&
        other.min[2] < own.max[2] - SETTLE_EPSILON &&
        other.max[2] > own.min[2] + SETTLE_EPSILON,
    )
    .sort((a, b) => a.min[1] - b.min[1])
  let rest = 0
  for (const other of under)
    if (other.min[1] < rest + height - SETTLE_EPSILON) rest = Math.max(rest, other.max[1])
  return rest
}

/** Quanto a escolha precisa subir (+) ou descer (−) para assentar; 0 = já assentada. */
export function sceneSettleOffset(document: MoldaSceneDocument, ids: readonly string[]): number {
  const selected = sceneCommandSelection(document, ids)
  const own = trueBounds(selected.index, selected.covered)
  if (!own) return 0
  const offset = restingHeight(own, supportsOf(selected.index, selected.covered)) - own.min[1]
  return Math.abs(offset) < SETTLE_EPSILON ? 0 : offset
}

/**
 * Assenta a escolha (Faísca): em cima da peça mais alta sob a pegada nova ou no chão. Usado no
 * MESMO comando da seta, do arrasto e do Copiar: um desfazer só, e nada fica no ar.
 */
export function settleSceneNodes(
  document: MoldaSceneDocument,
  ids: readonly string[],
): MoldaSceneDocument {
  const dy = sceneSettleOffset(document, ids)
  return dy ? offset(document, ids, [0, dy, 0]) : document
}

/**
 * Onde a escolha está pousada (o "Onde está" do Explorador, 17/12/2026): os limites de verdade
 * (o telhado pela base real), se a base está no chão e quais peças visíveis estão logo embaixo,
 * com o topo encostado na base dela e a pegada por baixo. `null` sem nada visível para medir.
 */
export function sceneRestingPlace(
  document: MoldaSceneDocument,
  ids: readonly string[],
): { bounds: Bounds; ground: boolean; supports: string[] } | null {
  const selected = sceneCommandSelection(document, ids)
  const own = trueBounds(selected.index, selected.covered)
  if (!own) return null
  const flags = evaluateSceneNodeFlags(selected.index.scene)
  const supports: string[] = []
  for (const node of selected.index.scene.nodes.values()) {
    if (node.kind !== 'mesh' || selected.covered.has(node.id) || flags.get(node.id)?.hidden)
      continue
    const other = trueBounds(selected.index, new Set([node.id]))
    if (
      other &&
      Math.abs(other.max[1] - own.min[1]) < 1e-6 &&
      other.min[0] < own.max[0] - SETTLE_EPSILON &&
      other.max[0] > own.min[0] + SETTLE_EPSILON &&
      other.min[2] < own.max[2] - SETTLE_EPSILON &&
      other.max[2] > own.min[2] + SETTLE_EPSILON
    )
      supports.push(node.id)
  }
  return { bounds: own, ground: Math.abs(own.min[1]) < 1e-6, supports }
}

/**
 * Os limites de verdade de cada peça visível (as miniaturas do "Ver de 3 jeitos" do Explorador):
 * o mesmo `trueBounds` de pousar e assentar, peça por peça, na ordem do documento.
 */
export function scenePieceBounds(
  document: MoldaSceneDocument,
): Array<{ id: string; bounds: Bounds }> {
  const index = indexSceneDocument(document)
  const flags = evaluateSceneNodeFlags(index.scene)
  const out: Array<{ id: string; bounds: Bounds }> = []
  for (const node of document.nodes) {
    if (node.kind !== 'mesh' || flags.get(node.id)?.hidden) continue
    const bounds = trueBounds(index, new Set([node.id]))
    if (bounds) out.push({ id: node.id, bounds })
  }
  return out
}

/**
 * Esticar ou encolher a escolha numa direção só do mundo (o Tamanho do Explorador: mais comprida
 * ou curta, mais grossa ou fina) até `length`, com a ponta MENOR parada. Na altura é a base (quem
 * está num apoio continua encostado nele); no chão a peça cresce para +x ou +z, de casa em casa,
 * como a prancha do canvas. Medida pelos limites de verdade (`trueBounds`).
 */
export function stretchSceneNodes(
  document: MoldaSceneDocument,
  ids: readonly string[],
  axis: 0 | 1 | 2,
  length: number,
): MoldaSceneDocument {
  requireScene(Number.isFinite(length) && length > 0, 'scale', 'Use um tamanho maior que zero.')
  const selected = sceneCommandSelection(document, ids)
  requireEditableScene(selected)
  const bounds = trueBounds(selected.index, selected.covered)
  requireScene(bounds, 'selection', 'Escolha uma peça.')
  const size = bounds.max[axis] - bounds.min[axis]
  requireScene(size > SETTLE_EPSILON, 'scale', 'Essa peça não tem tamanho nessa direção.')
  const factor = length / size
  const delta = identityMatrix()
  delta[axis * 5] = factor
  delta[12 + axis] = bounds.min[axis] * (1 - factor)
  return transformSceneNodes(document, ids, delta)
}

/** O Copiar da Faísca: a cópia ao lado da original, já assentada onde caiu. */
export function duplicateSceneNodesSettled(
  document: MoldaSceneDocument,
  ids: readonly string[],
  nextId?: SceneIdFactory,
): MoldaSceneDocument {
  const next = duplicateSceneNodesNearby(document, ids, nextId)
  if (next === document) return document
  const old = new Set(document.nodes.map((node) => node.id))
  const created = next.nodes.filter((node) => !old.has(node.id))
  const roots = created
    .filter((node) => node.parentId === null || old.has(node.parentId))
    .map((node) => node.id)
  return roots.length ? settleSceneNodes(next, roots) : next
}

export type SceneStackedKind = 'box' | 'wedge' | 'cylinder' | 'cone' | 'sphere' | 'torus' | 'roof'

function roofOf(document: MoldaSceneDocument, nodeId: string): MoldaSceneDocument {
  const node = document.nodes.find((entry) => entry.id === nodeId)
  requireScene(node?.kind === 'mesh', 'node', 'Escolha uma peça.')
  const geometries = document.geometries.map((geometry) =>
    geometry.id === node.geometryId && geometry.kind === 'cone'
      ? {
          ...geometry,
          from: [-SCENE_ROOF.halfWidth, geometry.from[1], -SCENE_ROOF.halfWidth] as Vec3,
          to: [SCENE_ROOF.halfWidth, geometry.to[1], SCENE_ROOF.halfWidth] as Vec3,
          tessellation: { around: SCENE_ROOF.around },
        }
      : geometry,
  )
  const nodes = document.nodes.map((entry) =>
    entry.id === nodeId && entry.transform.kind === 'trs'
      ? { ...entry, transform: { ...entry.transform, rotation: [...SCENE_ROOF.rotation] } }
      : entry,
  ) as MoldaSceneDocument['nodes']
  return finishSceneCommand({ ...document, nodes, geometries })
}

/** Os lugares do chão em ordem de distância do centro (empate: menor ângulo), de casa em casa. */
function floorSpots(step: number, rings: number): Array<[number, number]> {
  const spots: Array<[number, number]> = []
  for (let i = -rings; i <= rings; i++)
    for (let j = -rings; j <= rings; j++) spots.push([i * step, j * step])
  const angle = ([x, z]: [number, number]) => {
    const value = Math.atan2(z, x)
    return value < 0 ? value + Math.PI * 2 : value
  }
  return spots.sort(
    (a, b) => Math.hypot(...a) - Math.hypot(...b) || angle(a) - angle(b) || a[0] - b[0],
  )
}

/**
 * "Pôr na mesa" da Faísca: a forma nova pousa EM CIMA da peça escolhida (centrada nos limites dela,
 * a base no topo dela) ou, sem escolha, no chão, na casa livre mais perto do centro. Nada flutua:
 * a base da peça nova sempre encosta no topo do apoio ou no chão. Um comando só, um desfazer.
 */
export function addScenePrimitiveStacked(
  document: MoldaSceneDocument,
  kind: SceneStackedKind,
  name: string,
  selectedIds: readonly string[],
  nextId?: SceneIdFactory,
): MoldaSceneDocument {
  let next = addSceneShape(document, kind === 'roof' ? 'cone' : kind, name, nextId)
  const created = next.nodes.at(-1)!.id
  if (kind === 'roof') next = roofOf(next, created)
  const index = indexSceneDocument(next)
  const own = trueBounds(index, new Set([created]))
  requireScene(own, 'position', 'Não há espaço aqui. Escolha outro lugar para a peça.')
  const center = (bounds: Bounds, axis: 0 | 2) => (bounds.min[axis] + bounds.max[axis]) / 2
  const support = selectedIds.filter((id) => id !== created && index.scene.nodes.has(id))
  if (support.length) {
    const target = trueBounds(index, sceneCommandSelection(next, support).covered)
    if (target)
      return offset(
        next,
        [created],
        [
          center(target, 0) - center(own, 0),
          target.max[1] - own.min[1],
          center(target, 2) - center(own, 2),
        ],
      )
  }
  const obstacles = supportsOf(index, new Set([created]))
  const spot = floorSpots(SCENE_STACK_STEP, 24)
    .map(([x, z]): Vec3 => [x - center(own, 0), -own.min[1], z - center(own, 2)])
    .find((delta) => !obstacles.some((bounds) => intersects(moved(own, delta), bounds)))
  requireScene(spot, 'position', 'Não há espaço aqui. Escolha outro lugar para a peça.')
  return offset(next, [created], spot)
}

/**
 * Maior e Menor da Faísca: a peça cresce (ou encolhe) por igual em volta do meio da BASE dela, que
 * fica no lugar. Quem estava em cima de um apoio continua encostado nele.
 */
export function scaleSceneNodesOnBase(
  document: MoldaSceneDocument,
  ids: readonly string[],
  factor: number,
): MoldaSceneDocument {
  requireScene(Number.isFinite(factor) && factor > 0, 'scale', 'Use um tamanho maior que zero.')
  const selected = sceneCommandSelection(document, ids)
  requireEditableScene(selected)
  const bounds = sceneBounds(selected.index, { nodeIds: selected.covered, includeMirrors: false })
  requireScene(bounds, 'selection', 'Escolha uma peça.')
  const base: Vec3 = [
    (bounds.min[0] + bounds.max[0]) / 2,
    bounds.min[1],
    (bounds.min[2] + bounds.max[2]) / 2,
  ]
  const delta = identityMatrix()
  for (const axis of [0, 1, 2] as const) {
    delta[axis * 5] = factor
    delta[12 + axis] = base[axis] * (1 - factor)
  }
  return transformSceneNodes(document, ids, delta)
}

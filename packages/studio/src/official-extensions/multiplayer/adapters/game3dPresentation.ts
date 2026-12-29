/**
 * Apresentação do Jogo 3D no Multiplayer (MP-36): unidades, eixos e a forma de cada réplica.
 *
 * - 1 unidade do kernel = 1 bloco do motor (`SZGame3D`), y para cima, origem no centro do mundo;
 *   o quaternion `[x, y, z, w]` do kernel é o mesmo do `Object3D` do Three (sem conversão);
 * - o TAMANHO de uma réplica vem só dos colliders das regras (artefato compilado e hashado): o
 *   estado do kernel não tem escala e um modelo GLB do projeto nunca define colisão. O modelo,
 *   quando existe, é encaixado pela maior medida da forma das regras.
 */
import { type AdapterPresentationDescriptor, PresentationError } from '../adapter-runtime-contract'
import { isMoldaSceneDefinition } from '../moldaSceneIds'

export const GAME_3D_PRESENTATION: AdapterPresentationDescriptor = Object.freeze({
  engineId: 'game-3d',
  dimension: '3d',
  unitsPerKernelUnit: 1,
  verticalAxis: 'y-up',
  origin: 'world-origin',
})

export type Vector3 = readonly [number, number, number]
export type Quaternion = readonly [number, number, number, number]

/**
 * Uma peça visual, deslocada e girada no espaço da entidade, com a medida total em cada eixo:
 * - `box` e `sphere`: a primitiva unitária do motor esticada por eixo (`setScaleXYZ`);
 * - `capsule`: a cápsula do motor (`createCapsule`), em pé, com raio `size[0] / 2` e altura
 *   total `size[1]`, sem esticar (as pontas continuam redondas).
 */
export interface Game3dReplicaPart {
  readonly primitive: 'box' | 'sphere' | 'capsule'
  readonly offset: Vector3
  readonly rotation: Quaternion
  readonly size: Vector3
}

export interface Game3dReplicaShape {
  readonly definitionId: string
  readonly parts: readonly Game3dReplicaPart[]
  /** Caixa que envolve todas as peças, no espaço da entidade. */
  readonly center: Vector3
  readonly size: Vector3
}

interface ColliderAttachment {
  assetId?: unknown
  position?: readonly number[]
  rotation?: readonly number[]
}
interface CollisionAsset {
  kind?: unknown
  id?: unknown
  halfExtents?: readonly number[]
  radius?: unknown
  halfHeight?: unknown
  vertices?: readonly (readonly number[])[]
  scale?: readonly number[]
  heights?: readonly number[]
  /** O heightfield empacotado: as alturas em milímetros inteiros, separadas por vírgula. */
  millimetres?: unknown
}
interface RulesShape {
  dimension?: unknown
  entities?: readonly { id?: unknown; colliders?: readonly ColliderAttachment[] }[]
  assets?: readonly CollisionAsset[]
}

const vector = (value: readonly number[] | undefined, fallback: Vector3): Vector3 =>
  value && value.length >= 3 && value.slice(0, 3).every(Number.isFinite)
    ? [value[0]!, value[1]!, value[2]!]
    : fallback
const quaternion = (value: readonly number[] | undefined): Quaternion =>
  value && value.length >= 4 && value.slice(0, 4).every(Number.isFinite)
    ? [value[0]!, value[1]!, value[2]!, value[3]!]
    : [0, 0, 0, 1]
const positive = (value: unknown) => (typeof value === 'number' && value > 0 ? value : null)

/** Gira um vetor por um quaternion unitário (q · v · q⁻¹). */
export function rotateVector(q: Quaternion, v: Vector3): Vector3 {
  const [x, y, z, w] = q
  const ix = w * v[0] + y * v[2] - z * v[1]
  const iy = w * v[1] + z * v[0] - x * v[2]
  const iz = w * v[2] + x * v[1] - y * v[0]
  const iw = -x * v[0] - y * v[1] - z * v[2]
  return [
    ix * w + iw * -x + iy * -z - iz * -y,
    iy * w + iw * -y + iz * -x - ix * -z,
    iz * w + iw * -z + ix * -y - iy * -x,
  ]
}

/** As peças de um collider, ainda no espaço do próprio collider. */
function partsOf(asset: CollisionAsset): Omit<Game3dReplicaPart, 'rotation'>[] | null {
  switch (asset.kind) {
    case 'box': {
      const half = vector(asset.halfExtents, [0, 0, 0])
      if (!half.every((value) => value > 0)) return null
      return [
        { primitive: 'box', offset: [0, 0, 0], size: [half[0] * 2, half[1] * 2, half[2] * 2] },
      ]
    }
    case 'sphere': {
      const radius = positive(asset.radius)
      if (radius === null) return null
      return [
        { primitive: 'sphere', offset: [0, 0, 0], size: [radius * 2, radius * 2, radius * 2] },
      ]
    }
    case 'capsule': {
      // Cápsula em pé (`capsule_y` no kernel): a cápsula do motor, com a altura total (meio
      // corpo + as duas pontas) e o mesmo raio.
      const radius = positive(asset.radius)
      const halfHeight = positive(asset.halfHeight)
      if (radius === null || halfHeight === null) return null
      return [
        {
          primitive: 'capsule',
          offset: [0, 0, 0],
          size: [radius * 2, (halfHeight + radius) * 2, radius * 2],
        },
      ]
    }
    case 'convex': {
      const points = (asset.vertices ?? []).filter(
        (point) => point.length >= 3 && point.slice(0, 3).every(Number.isFinite),
      )
      if (points.length < 4) return null
      const min = [0, 1, 2].map((axis) => Math.min(...points.map((point) => point[axis]!)))
      const max = [0, 1, 2].map((axis) => Math.max(...points.map((point) => point[axis]!)))
      return [
        {
          primitive: 'box',
          offset: [(min[0]! + max[0]!) / 2, (min[1]! + max[1]!) / 2, (min[2]! + max[2]!) / 2],
          size: [
            Math.max(max[0]! - min[0]!, 0.01),
            Math.max(max[1]! - min[1]!, 0.01),
            Math.max(max[2]! - min[2]!, 0.01),
          ],
        },
      ]
    }
    case 'heightfield':
    case 'packed-heightfield': {
      // Terreno: a placa que ele ocupa, com a altura do ponto mais alto.
      const scale = vector(asset.scale, [1, 1, 1])
      const heights =
        asset.kind === 'heightfield'
          ? (asset.heights ?? [])
          : typeof asset.millimetres === 'string'
            ? asset.millimetres.split(',').map((value) => Number(value) / 1000)
            : []
      const top = Math.max(0, ...heights.filter(Number.isFinite)) * scale[1]
      const height = Math.max(top, 0.05)
      return [
        {
          primitive: 'box',
          offset: [0, height / 2, 0],
          size: [Math.abs(scale[0]), height, Math.abs(scale[2])],
        },
      ]
    }
    default:
      return null
  }
}

/**
 * A forma de cada definição, NA ORDEM de `rules.entities` (o índice é a chave `kind` do catálogo
 * de apresentação). Uma definição sem collider conhecido não pode virar réplica.
 */
export function game3dReplicaShapes(rules: unknown): readonly Game3dReplicaShape[] {
  const shape = (rules ?? {}) as RulesShape
  if (shape.dimension !== '3d' || !Array.isArray(shape.entities))
    throw new PresentationError('ENGINE_MISMATCH', 'O Jogo 3D só apresenta regras 3D.')
  const assets = new Map(
    (shape.assets ?? []).flatMap((asset) =>
      typeof asset.id === 'string' ? [[asset.id, asset] as const] : [],
    ),
  )
  return shape.entities.map((entity) => {
    const definitionId = typeof entity.id === 'string' ? entity.id : ''
    // O cenário do Molda (MP-36): o próprio jogo o desenha com o módulo das cenas; a réplica dele
    // não tem peça nenhuma (a malha do kernel só colide).
    if (isMoldaSceneDefinition(definitionId))
      return Object.freeze({
        definitionId,
        parts: Object.freeze([]),
        center: [0, 0, 0],
        size: [0, 0, 0],
      } satisfies Game3dReplicaShape)
    const parts: Game3dReplicaPart[] = []
    for (const attachment of entity.colliders ?? []) {
      const asset = typeof attachment.assetId === 'string' ? assets.get(attachment.assetId) : null
      const pieces = asset ? partsOf(asset) : null
      if (!pieces)
        throw new PresentationError(
          'PRESENTATION_INVALID',
          `A definição "${definitionId}" tem um collider sem forma conhecida.`,
        )
      const rotation = quaternion(attachment.rotation)
      const position = vector(attachment.position, [0, 0, 0])
      for (const piece of pieces) {
        const turned = rotateVector(rotation, piece.offset)
        parts.push({
          ...piece,
          offset: [position[0] + turned[0], position[1] + turned[1], position[2] + turned[2]],
          rotation,
        })
      }
    }
    if (!parts.length)
      throw new PresentationError(
        'PRESENTATION_INVALID',
        `A definição "${definitionId}" não tem collider para dar tamanho à réplica.`,
      )
    const min = [Infinity, Infinity, Infinity]
    const max = [-Infinity, -Infinity, -Infinity]
    for (const part of parts)
      for (const sx of [-0.5, 0.5])
        for (const sy of [-0.5, 0.5])
          for (const sz of [-0.5, 0.5]) {
            const corner = rotateVector(part.rotation, [
              sx * part.size[0],
              sy * part.size[1],
              sz * part.size[2],
            ])
            for (let axis = 0; axis < 3; axis++) {
              const value = part.offset[axis]! + corner[axis]!
              min[axis] = Math.min(min[axis]!, value)
              max[axis] = Math.max(max[axis]!, value)
            }
          }
    const shape: Game3dReplicaShape = {
      definitionId,
      parts: Object.freeze(parts),
      center: [(min[0]! + max[0]!) / 2, (min[1]! + max[1]!) / 2, (min[2]! + max[2]!) / 2],
      size: [max[0]! - min[0]!, max[1]! - min[1]!, max[2]! - min[2]!],
    }
    return Object.freeze(shape)
  })
}

/** Lado final do GLB: a maior medida das regras, aplicada como escala ao modelo de uma unidade. */
export function game3dModelSize(shape: Game3dReplicaShape): number {
  return Math.max(...shape.size)
}

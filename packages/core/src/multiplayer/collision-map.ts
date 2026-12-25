import { z } from 'zod'
import { canonicalJson, sha256Hex } from '../creations/content-fingerprint'
import { multiplayerErrorView } from './errors'
import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'
import type {
  BoxCollisionAsset,
  EntityDefinition,
  EntityInstance,
  PhysicsSettings,
  Vector3,
} from './rule-bindings.generated'
import { copyRuleWireJson } from './rule-wire'
import type { MultiplayerDimension, ParseResult } from './types'

const number = z.number().min(-limits.maxNumericMagnitude).max(limits.maxNumericMagnitude)
const vector = z.tuple([number, number, number])
const schema = z.strictObject({
  dimension: z.enum(['2d', '3d']),
  boxes: z.array(z.strictObject({ center: vector, halfExtents: vector })).max(limits.maxColliders),
  firstEntityId: z.number().int().min(1).max(limits.maxUint32),
  colliderBudget: z.number().int().min(0).max(limits.maxColliders).default(limits.maxColliders),
  /**
   * Atrito do terreno (a mesma faixa do `PhysicsSettings`). Sem o campo, 0,8, o valor de sempre: o
   * hash do mapa do Mundo 3D não muda. O Jogo 2D Avançado compila o chão da campanha com 0 (MP-35),
   * porque o herói da campanha anda em velocidade constante, sem atrito de chão.
   */
  friction: z.number().min(0).max(10).optional(),
})
const standardPhysics: PhysicsSettings = {
  sensor: false,
  gravityScale: 0,
  friction: 0.8,
  restitution: 0,
  linearDamping: 0,
  angularDamping: 0,
  moveSpeed: 0,
  jumpSpeed: 0,
  maxSpeed: 1,
}
export interface CompiledCollisionMap {
  readonly version: 1
  readonly dimension: MultiplayerDimension
  readonly geometryHash: string
  readonly assets: readonly BoxCollisionAsset[]
  readonly entities: readonly EntityDefinition[]
  readonly initialState: readonly EntityInstance[]
}
/** AABB output from an engine's terrain mesher. Compiles once, never in a room tick. */
export async function compileCollisionMap(
  input: unknown,
): Promise<ParseResult<CompiledCollisionMap>> {
  function invalid(
    code: 'RULES_INVALID' | 'RULES_BUDGET_EXCEEDED',
    path = '$',
  ): ParseResult<CompiledCollisionMap> {
    return {
      ok: false,
      diagnostics: [{ code, path, message: multiplayerErrorView(code, 'child').message }],
    }
  }
  const copied = copyRuleWireJson(input, limits.maxRulesBytes)
  if (!copied.ok)
    return invalid(
      copied.issue.reason === 'budget' ? 'RULES_BUDGET_EXCEEDED' : 'RULES_INVALID',
      copied.issue.path,
    )
  const parsed = schema.safeParse(copied.value)
  if (!parsed.success)
    return invalid(
      parsed.error.issues.some((i) => i.code === 'too_big')
        ? 'RULES_BUDGET_EXCEEDED'
        : 'RULES_INVALID',
    )
  const { dimension, firstEntityId, colliderBudget } = parsed.data
  const physics: PhysicsSettings =
    parsed.data.friction === undefined
      ? standardPhysics
      : { ...standardPhysics, friction: parsed.data.friction }
  for (const box of parsed.data.boxes) {
    const minimum = 1 / limits.collisionExtentScale
    if (box.halfExtents[0] < minimum || box.halfExtents[1] < minimum)
      return invalid('RULES_INVALID')
    if (
      dimension === '2d'
        ? box.center[2] !== 0 || box.halfExtents[2] !== 0
        : box.halfExtents[2] < minimum
    )
      return invalid('RULES_INVALID')
  }
  // Identical noninteractive terrain boxes represent the same collision volume.
  const unique = new Map(parsed.data.boxes.map((box) => [canonicalJson(box), box]))
  const boxes = [...unique.values()].sort((a, b) => {
    const left = [...a.center, ...a.halfExtents],
      right = [...b.center, ...b.halfExtents]
    for (let i = 0; i < left.length; i++) {
      const x = left[i]!,
        y = right[i]!
      if (x < y) return -1
      if (x > y) return 1
    }
    return 0
  })
  if (boxes.length > colliderBudget) return invalid('RULES_BUDGET_EXCEEDED')
  const count = Math.ceil(boxes.length / limits.maxTemplateColliders)
  if (count > 0 && firstEntityId + count - 1 > limits.maxUint32) return invalid('RULES_INVALID')
  const geometryHash = await sha256Hex(canonicalJson({ version: 1, dimension, boxes, physics }))
  const prefix = `map-${geometryHash.slice(0, 40)}`
  const assets: BoxCollisionAsset[] = [],
    entities: EntityDefinition[] = [],
    initialState: EntityInstance[] = []
  const shapes = new Map<string, string>()
  for (let start = 0; start < boxes.length; start += limits.maxTemplateColliders) {
    const part = boxes.slice(start, start + limits.maxTemplateColliders),
      index = entities.length
    const axis = (i: 0 | 1 | 2) =>
      (Math.min(...part.map((b) => b.center[i])) + Math.max(...part.map((b) => b.center[i]))) / 2
    const origin: Vector3 = [axis(0), axis(1), axis(2)]
    const id = `${prefix}-chunk-${index}`
    const colliders = part.map((box, i) => {
      const key = canonicalJson(box.halfExtents)
      let assetId = shapes.get(key)
      if (!assetId) {
        assetId = `${prefix}-shape-${assets.length}`
        shapes.set(key, assetId)
        assets.push({ kind: 'box', id: assetId, halfExtents: box.halfExtents })
      }
      return {
        id: `collider-${String(i).padStart(2, '0')}`,
        assetId,
        position: [
          box.center[0] - origin[0],
          box.center[1] - origin[1],
          box.center[2] - origin[2],
        ] as Vector3,
        rotation: [0, 0, 0, 1] as const,
      }
    })
    entities.push({
      id,
      owner: 'world',
      bodyKind: 'static',
      controller: 'none',
      maxInstances: 1,
      fields: [],
      colliders,
      physics,
    })
    initialState.push({
      entityId: firstEntityId + index,
      generation: 1,
      definitionId: id,
      ownerSlot: null,
      position: origin,
      rotation: [0, 0, 0, 1],
      fields: [],
      playerBinding: false,
    })
  }
  return {
    ok: true,
    value: { version: 1, dimension, geometryHash, assets, entities, initialState },
  }
}

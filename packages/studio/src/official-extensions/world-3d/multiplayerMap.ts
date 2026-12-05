/**
 * O mapa PUBLICADO do Mundo 3D para a partida compartilhada (MP-38): a foto do mundo que o motor
 * tira quando tudo carregou (`exportCollisionMap`, `runtimeHost.ts`) vira geometria de colisão
 * limitada para o kernel, com um hash do terreno. Compila uma vez (na publicação), nunca num tick.
 *
 * - TERRENO: um heightfield estático de até 65 x 65 amostras (o teto do kernel). O kernel lê as
 *   linhas ao longo de x e as colunas ao longo de z; a foto do motor guarda as linhas ao longo de
 *   z, então as amostras são transpostas aqui (medido no kernel qualificado).
 * - OBSTÁCULOS: cada colisor do mundo (um círculo no chão) vira uma caixa de 4 m de altura, de
 *   1 m abaixo do chão até 3 m acima. As caixas e as quatro paredes dos limites do jogador vão
 *   para o `compileCollisionMap` do Core, que as junta 16 por corpo estático ("chunks").
 * - LIMITES: colisores, entidades e bytes de geometria somados aos das regras não passam dos
 *   limites do kernel. Fora deles, a recusa diz ONDE o mapa está mais cheio (o quadro de 80 m, o
 *   mesmo do motor) e o que simplificar.
 * - IMUTÁVEL: o mapa é congelado em profundidade e não guarda nada do documento do projeto. Cada
 *   sala nova começa dele; o que muda na partida são as entidades das regras, nunca o mapa.
 *
 * Água e cenário do Molda ainda não entram no kernel (dependências registradas na MP-38).
 */
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations/content-fingerprint'
import {
  type CollisionAsset,
  compileCollisionMap,
  type EntityDefinition,
  type EntityInstance,
  estimateRuleCost,
  MULTIPLAYER_LIMITS_V1,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { z } from 'zod'
import type { World3dCollisionMapExport, World3dMapCollider } from './runtimeContract'

export const WORLD_3D_MAP_VERSION = 1
/** Prefixo da definição do terreno nas regras; o resto do id são 40 caracteres do hash. */
export const WORLD_3D_TERRAIN_PREFIX = 'terreno-'
/** O quadro do motor (`chunkGrid`, 80 m): é por ele que a recusa aponta o lugar. */
export const WORLD_3D_MAP_CELL = 80
/** Altura das caixas de obstáculo: de 1 m abaixo do chão a 3 m acima. */
const OBSTACLE_BELOW = 1
const OBSTACLE_ABOVE = 3
const WALL_HALF_THICKNESS = 0.5

export type World3dMapIssueCode =
  | 'MAP_NOT_READY'
  | 'MAP_MODELS_PENDING'
  | 'MAP_SCENE_UNSUPPORTED'
  | 'MAP_WATER_UNSUPPORTED'
  | 'MAP_COLLIDERS_EXCEEDED'
  | 'MAP_ENTITIES_EXCEEDED'
  | 'MAP_GEOMETRY_EXCEEDED'
  | 'MAP_INVALID'

/** Onde o mapa está mais cheio: o centro do quadro de 80 m e a posição dele na grade. */
export interface World3dMapLocation {
  readonly x: number
  readonly z: number
  readonly cell: { readonly column: number; readonly row: number }
}

export interface World3dMapIssue {
  readonly code: World3dMapIssueCode
  readonly message: string
  readonly suggestion: string
  readonly location: World3dMapLocation | null
}

export interface World3dMapBudget {
  readonly colliders: number
  readonly entities: number
  readonly geometryBytes: number
}

export interface World3dPublishedMap {
  readonly version: 1
  readonly engineId: 'world-3d'
  /** SHA-256 do terreno, dos obstáculos e dos limites: muda com qualquer mudança do mapa. */
  readonly terrainHash: string
  readonly geometryHash: string
  readonly worldSize: number
  readonly bounds: World3dCollisionMapExport['bounds']
  readonly assets: readonly CollisionAsset[]
  readonly entities: readonly EntityDefinition[]
  readonly initialState: readonly EntityInstance[]
  readonly budget: World3dMapBudget
  /**
   * Os colisores da foto (círculos no chão), para uma tela conferir se o mundo que ela abriu é o
   * publicado: o mesmo terreno com uma árvore mudada de lugar é outro mundo.
   */
  readonly colliders: readonly World3dMapCollider[]
}

export type World3dMapResult =
  | { readonly ok: true; readonly map: World3dPublishedMap }
  | { readonly ok: false; readonly issues: readonly World3dMapIssue[] }

export interface World3dMapOptions {
  /** O primeiro id livre de entidade (o mapa ocupa ids consecutivos a partir dele). */
  readonly firstEntityId: number
  /** Colisores que sobram para o mapa depois das regras (padrão: o limite inteiro). */
  readonly colliderBudget?: number
  /** Entidades que sobram para o mapa depois das regras. */
  readonly entityBudget?: number
  /** Bytes de geometria que sobram para o mapa depois das regras. */
  readonly geometryBudget?: number
}

type Box = { center: [number, number, number]; halfExtents: [number, number, number] }

const limits = MULTIPLAYER_LIMITS_V1
const number = z.number().finite()
const snapshotSchema = z
  .object({
    version: z.literal(1),
    worldSize: number.min(40).max(600),
    bounds: z.object({ minX: number, maxX: number, minZ: number, maxZ: number }).strict(),
    terrain: z
      .object({
        rows: number.int().min(2).max(limits.maxHeightfieldSide),
        columns: number.int().min(2).max(limits.maxHeightfieldSide),
        heights: z.array(number).max(limits.maxHeightfieldSide ** 2),
        sizeX: number.positive(),
        sizeZ: number.positive(),
      })
      .strict(),
    // Preserve a localized budget refusal for valid large worlds; cap hostile capture responses.
    colliders: z
      .array(z.object({ x: number, z: number, r: number.positive(), ground: number }).strict())
      .max(50_000),
    waterLevel: number.nullable(),
    scene: z.literal('molda').nullable(),
  })
  .strict()
  .refine(
    (map) =>
      map.terrain.heights.length === map.terrain.rows * map.terrain.columns &&
      map.terrain.sizeX === map.worldSize &&
      map.terrain.sizeZ === map.worldSize &&
      map.bounds.minX < map.bounds.maxX &&
      map.bounds.minZ < map.bounds.maxZ &&
      map.bounds.minX >= -map.worldSize / 2 &&
      map.bounds.maxX <= map.worldSize / 2 &&
      map.bounds.minZ >= -map.worldSize / 2 &&
      map.bounds.maxZ <= map.worldSize / 2,
  )
const captureSchema = z.union([
  snapshotSchema,
  z.object({ ok: z.literal(true), map: snapshotSchema }).strict(),
  z
    .object({ ok: z.literal(false), code: z.enum(['MAP_NOT_READY', 'MAP_MODELS_PENDING']) })
    .strict(),
])
const PHYSICS = Object.freeze({
  sensor: false,
  gravityScale: 0,
  friction: 0.8,
  restitution: 0,
  linearDamping: 0,
  angularDamping: 0,
  moveSpeed: 0,
  jumpSpeed: 0,
  maxSpeed: 1,
})

const mm = (value: number) => Math.round(value * 1000) / 1000

function issue(
  code: World3dMapIssueCode,
  message: string,
  suggestion: string,
  location: World3dMapLocation | null = null,
): World3dMapIssue {
  return Object.freeze({ code, message, suggestion, location })
}

function refuse(...issues: World3dMapIssue[]): World3dMapResult {
  return Object.freeze({ ok: false, issues: Object.freeze(issues) })
}

/** O quadro de 80 m com mais obstáculos (o primeiro, em caso de empate). */
export function densestWorld3dCell(
  colliders: readonly World3dMapCollider[],
  worldSize: number,
): World3dMapLocation | null {
  if (colliders.length === 0) return null
  const half = worldSize / 2
  const counts = new Map<string, { column: number; row: number; count: number }>()
  for (const c of colliders) {
    const column = Math.max(0, Math.floor((c.x + half) / WORLD_3D_MAP_CELL))
    const row = Math.max(0, Math.floor((c.z + half) / WORLD_3D_MAP_CELL))
    const key = `${column}:${row}`
    const slot = counts.get(key) ?? { column, row, count: 0 }
    slot.count++
    counts.set(key, slot)
  }
  let best: { column: number; row: number; count: number } | null = null
  for (const slot of counts.values()) {
    if (
      !best ||
      slot.count > best.count ||
      (slot.count === best.count &&
        (slot.row < best.row || (slot.row === best.row && slot.column < best.column)))
    )
      best = slot
  }
  if (!best) return null
  const centerOf = (index: number) =>
    Math.round(Math.min(half, -half + (index + 0.5) * WORLD_3D_MAP_CELL))
  return Object.freeze({
    x: centerOf(best.column),
    z: centerOf(best.row),
    cell: Object.freeze({ column: best.column, row: best.row }),
  })
}

function obstacleBoxes(map: World3dCollisionMapExport): Box[] {
  const boxes: Box[] = []
  const minimum = 1 / limits.collisionExtentScale
  for (const c of map.colliders) {
    const r = Math.max(minimum, mm(c.r))
    const half = (OBSTACLE_BELOW + OBSTACLE_ABOVE) / 2
    boxes.push({
      center: [mm(c.x), mm(c.ground - OBSTACLE_BELOW + half), mm(c.z)],
      halfExtents: [r, half, r],
    })
  }
  const heights = map.terrain.heights
  let low = Number.POSITIVE_INFINITY
  let high = Number.NEGATIVE_INFINITY
  for (const h of heights) {
    if (h < low) low = h
    if (h > high) high = h
  }
  const bottom = low - 5
  const top = high + 10
  const midY = mm((bottom + top) / 2)
  const halfY = mm((top - bottom) / 2)
  const { minX, maxX, minZ, maxZ } = map.bounds
  const t = WALL_HALF_THICKNESS
  const spanX = mm((maxX - minX) / 2 + 2 * t)
  const spanZ = mm((maxZ - minZ) / 2 + 2 * t)
  const midX = mm((minX + maxX) / 2)
  const midZ = mm((minZ + maxZ) / 2)
  boxes.push(
    { center: [mm(minX - t), midY, midZ], halfExtents: [t, halfY, spanZ] },
    { center: [mm(maxX + t), midY, midZ], halfExtents: [t, halfY, spanZ] },
    { center: [midX, midY, mm(minZ - t)], halfExtents: [spanX, halfY, t] },
    { center: [midX, midY, mm(maxZ + t)], halfExtents: [spanX, halfY, t] },
  )
  return boxes
}

/** As amostras na ordem do kernel: linhas ao longo de x, colunas ao longo de z. */
function kernelHeights(terrain: World3dCollisionMapExport['terrain']): number[] {
  const out: number[] = []
  for (let x = 0; x < terrain.columns; x++)
    for (let z = 0; z < terrain.rows; z++) out.push(terrain.heights[z * terrain.columns + x] ?? 0)
  return out
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const item of Object.values(value)) deepFreeze(item)
    Object.freeze(value)
  }
  return value
}

function unwrap(input: unknown): World3dCollisionMapExport | World3dMapIssue {
  const parsed = captureSchema.safeParse(input)
  if (!parsed.success)
    return issue(
      'MAP_INVALID',
      'A foto do mapa tem dados ou dimensões incompatíveis.',
      'Abra o mundo no ambiente aprovado para medir o mapa de novo.',
    )
  const value = parsed.data
  if ('ok' in value) {
    if (value.ok) return value.map
    return value.code === 'MAP_MODELS_PENDING'
      ? issue(
          'MAP_MODELS_PENDING',
          'O mundo ainda está carregando os modelos.',
          'Espere o mundo terminar de carregar e tente de novo.',
        )
      : issue(
          'MAP_NOT_READY',
          'O mundo ainda não começou.',
          'Rode o mundo uma vez antes de publicar para jogar junto.',
        )
  }
  return value
}

/** Compila a foto do mundo em geometria de colisão limitada para o kernel. */
export async function compileWorld3dMap(
  input: unknown,
  options: World3dMapOptions,
): Promise<World3dMapResult> {
  const exported = unwrap(input)
  if ('code' in exported) return refuse(exported)
  if (exported.version !== WORLD_3D_MAP_VERSION) {
    return refuse(
      issue(
        'MAP_INVALID',
        'Este mapa veio de outra versão do Mundo 3D.',
        'Abra o mundo de novo para ele ser medido outra vez.',
      ),
    )
  }
  if (exported.scene === 'molda') {
    return refuse(
      issue(
        'MAP_SCENE_UNSUPPORTED',
        'Cenários do Molda ainda não entram no jogo junto.',
        'Para jogar junto, use o terreno do próprio Mundo 3D.',
      ),
    )
  }
  const waterLevel = exported.waterLevel
  if (waterLevel !== null && exported.terrain.heights.some((height) => height < waterLevel))
    return refuse(
      issue(
        'MAP_WATER_UNSUPPORTED',
        'A água deste mundo ainda não tem colisão no jogo junto.',
        'Use um mundo sem áreas alagadas para jogar junto. O original foi preservado.',
      ),
    )
  const { terrain } = exported
  if (
    terrain.rows < 2 ||
    terrain.columns < 2 ||
    terrain.rows > limits.maxHeightfieldSide ||
    terrain.columns > limits.maxHeightfieldSide ||
    terrain.heights.length !== terrain.rows * terrain.columns ||
    !terrain.heights.every(Number.isFinite)
  ) {
    return refuse(
      issue(
        'MAP_INVALID',
        'O chão deste mundo não pôde ser medido.',
        'Abra o mundo de novo para ele ser medido outra vez.',
      ),
    )
  }
  const colliderBudget = Math.max(
    0,
    Math.min(limits.maxColliders, options.colliderBudget ?? limits.maxColliders),
  )
  const entityBudget = Math.max(0, options.entityBudget ?? limits.maxEntities)
  const geometryBudget = Math.max(0, options.geometryBudget ?? limits.maxCollisionGeometryBytes)
  const densest = densestWorld3dCell(exported.colliders, exported.worldSize)
  const where = densest ? ` perto de x ${densest.x}, z ${densest.z}` : ''
  const boxes = obstacleBoxes(exported)
  const unique = new Map(boxes.map((box) => [canonicalJson(box), box]))
  // O terreno ocupa um colisor e uma entidade; as caixas vão de 16 em 16 por entidade.
  const colliders = unique.size + 1
  const entities = Math.ceil(unique.size / limits.maxTemplateColliders) + 1
  const heightBytes =
    limits.heightfieldGeometryBaseBytes +
    terrain.rows * terrain.columns * limits.heightfieldGeometrySampleBytes
  const geometryBytes = heightBytes + unique.size * limits.primitiveGeometryByteBudget
  const issues: World3dMapIssue[] = []
  if (colliders > colliderBudget) {
    issues.push(
      issue(
        'MAP_COLLIDERS_EXCEEDED',
        `O mundo tem obstáculos demais para jogar junto: ${colliders} de ${colliderBudget}.`,
        `Tire algumas árvores, casas ou objetos${where} (a parte mais cheia do mundo).`,
        densest,
      ),
    )
  }
  if (entities > entityBudget) {
    issues.push(
      issue(
        'MAP_ENTITIES_EXCEEDED',
        `O mapa e as regras passam do limite de coisas na partida: ${entities} de ${entityBudget}.`,
        `Tire obstáculos${where} ou diminua quantas coisas as regras podem criar.`,
        densest,
      ),
    )
  }
  if (geometryBytes > geometryBudget) {
    issues.push(
      issue(
        'MAP_GEOMETRY_EXCEEDED',
        'O formato do mundo ficou grande demais para jogar junto.',
        `Tire obstáculos${where} ou use um mundo menor.`,
        densest,
      ),
    )
  }
  if (issues.length) return refuse(...issues)

  const compiled = await compileCollisionMap({
    dimension: '3d',
    boxes: [...unique.values()],
    firstEntityId: options.firstEntityId + 1,
    colliderBudget: colliderBudget - 1,
  })
  if (!compiled.ok) {
    return refuse(
      issue(
        compiled.diagnostics.some((d) => d.code === 'RULES_BUDGET_EXCEEDED')
          ? 'MAP_COLLIDERS_EXCEEDED'
          : 'MAP_INVALID',
        'O mapa deste mundo não coube no jogo junto.',
        `Tire algumas árvores, casas ou objetos${where} ou use um mundo menor.`,
        densest,
      ),
    )
  }
  const heights = kernelHeights(terrain)
  const terrainHash = await sha256Hex(
    canonicalJson({
      version: WORLD_3D_MAP_VERSION,
      engineId: 'world-3d',
      heightfield: { rows: terrain.columns, columns: terrain.rows, heights },
      size: [terrain.sizeX, terrain.sizeZ],
      bounds: exported.bounds,
      geometryHash: compiled.value.geometryHash,
    }),
  )
  const terrainId = `${WORLD_3D_TERRAIN_PREFIX}${terrainHash.slice(0, 40)}`
  const field: CollisionAsset = {
    kind: 'heightfield',
    id: `${terrainId}-campo`,
    rows: terrain.columns,
    columns: terrain.rows,
    scale: [terrain.sizeX, 1, terrain.sizeZ],
    heights,
  }
  const ground: EntityDefinition = {
    id: terrainId,
    owner: 'world',
    bodyKind: 'static',
    controller: 'none',
    maxInstances: 1,
    fields: [],
    colliders: [
      { id: 'collider-00', assetId: field.id, position: [0, 0, 0], rotation: [0, 0, 0, 1] },
    ],
    physics: { ...PHYSICS },
  }
  const groundInstance: EntityInstance = {
    entityId: options.firstEntityId,
    generation: 1,
    definitionId: terrainId,
    ownerSlot: null,
    position: [0, 0, 0],
    rotation: [0, 0, 0, 1],
    fields: [],
    playerBinding: false,
  }
  const map: World3dPublishedMap = {
    version: 1,
    engineId: 'world-3d',
    terrainHash,
    geometryHash: compiled.value.geometryHash,
    worldSize: exported.worldSize,
    bounds: { ...exported.bounds },
    assets: [field, ...compiled.value.assets],
    entities: [ground, ...compiled.value.entities],
    initialState: [groundInstance, ...compiled.value.initialState],
    budget: { colliders, entities, geometryBytes },
    colliders: exported.colliders.map((collider) => ({ ...collider })),
  }
  return Object.freeze({ ok: true, map: deepFreeze(JSON.parse(JSON.stringify(map))) })
}

export type World3dRulesResult =
  | { readonly ok: true; readonly rules: RulesArtifact; readonly map: World3dPublishedMap }
  | { readonly ok: false; readonly issues: readonly World3dMapIssue[] }

/**
 * As regras da partida com o mapa publicado: as entidades do mapa entram DEPOIS das das regras,
 * com ids depois do maior id do estado inicial, e o orçamento do mapa é o que as regras deixam.
 * O resultado passa pelo validador do Core.
 */
export async function withWorld3dMap(rules: unknown, input: unknown): Promise<World3dRulesResult> {
  const parsed = validateRules(rules)
  if (!parsed.ok) {
    return refuse(
      issue(
        'MAP_INVALID',
        'As regras do jogo junto não estão prontas.',
        'Confira os blocos do Multiplayer antes de publicar.',
      ),
    ) as World3dRulesResult
  }
  const base = parsed.value
  // Os prefixos do mapa são reservados: uma definição das regras com um deles seria lida como mapa.
  if (base.entities.some((definition) => isWorld3dMapDefinition(definition.id))) {
    return refuse(
      issue(
        'MAP_INVALID',
        'Estas regras já têm um mapa ou usam um nome reservado ao mapa (terreno-, map-).',
        'Compile as regras de novo, com outros nomes, antes de juntar o mapa.',
      ),
    ) as World3dRulesResult
  }
  const cost = estimateRuleCost(base)
  const firstEntityId =
    base.initialState.entities.reduce((max, entity) => Math.max(max, entity.entityId), 0) + 1
  const compiled = await compileWorld3dMap(input, {
    firstEntityId,
    colliderBudget: limits.maxColliders - cost.maxColliders,
    entityBudget: limits.maxEntities - cost.maxEntities,
    geometryBudget: limits.maxCollisionGeometryBytes - cost.collisionGeometryBytes,
  })
  if (!compiled.ok) return compiled
  const { map } = compiled
  const merged = {
    ...base,
    entities: [...base.entities, ...map.entities],
    assets: [...base.assets, ...map.assets],
    initialState: {
      ...base.initialState,
      entities: [...base.initialState.entities, ...map.initialState],
    },
  }
  const checked = validateRules(JSON.parse(JSON.stringify(merged)))
  if (!checked.ok) {
    return refuse(
      issue(
        checked.diagnostics.some((d) => d.code === 'RULES_BUDGET_EXCEEDED')
          ? 'MAP_GEOMETRY_EXCEEDED'
          : 'MAP_INVALID',
        'O mapa e as regras juntos não couberam no jogo junto.',
        'Tire obstáculos do mundo ou diminua quantas coisas as regras podem criar.',
        null,
      ),
    ) as World3dRulesResult
  }
  return Object.freeze({ ok: true, rules: checked.value, map })
}

/** O começo (40 caracteres) do hash do terreno embutido nas regras, ou `null` sem mapa. */
export function world3dMapHashOf(rules: unknown): string | null {
  const entities = (rules as { entities?: readonly { id?: unknown }[] } | null)?.entities
  if (!Array.isArray(entities)) return null
  const terrain = entities.filter(
    (definition) =>
      typeof definition?.id === 'string' && definition.id.startsWith(WORLD_3D_TERRAIN_PREFIX),
  )
  if (terrain.length !== 1) return null
  const id = terrain[0]?.id
  return typeof id === 'string' && /^terreno-[0-9a-f]{40}$/.test(id)
    ? id.slice(WORLD_3D_TERRAIN_PREFIX.length)
    : null
}

/** As definições do mapa (terreno e obstáculos) não viram réplica: o visual já está no mundo. */
export function isWorld3dMapDefinition(definitionId: string): boolean {
  return definitionId.startsWith(WORLD_3D_TERRAIN_PREFIX) || definitionId.startsWith('map-')
}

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
 * Lote D do passo 3 (25/12/2026):
 * - PRECISÃO DO CHÃO: a foto traz também a grade em que o motor anda (`field`, medida pelo script
 *   da foto, `multiplayerField.ts`). Com a grade de 64 células (ou um divisor de 64), as 65 x 65
 *   amostras já são os vértices do motor e o mapa sai como sempre (os mesmos bytes e hash). Com
 *   outra grade, o chão vira PLACAS de heightfield empacotado na grade do motor
 *   (`multiplayerTerrain.ts`), a menos de 6 mm do chão do motor em todo ponto; o que não couber
 *   nos limites do kernel é recusado com o lugar e o que mudar.
 * - ÁGUA: a regra do jogo individual (resgate a 1,1 m de fundura) entra como regra do kernel
 *   (`multiplayerWater.ts`). A ponte é uma malha parada do kernel (`multiplayerBridge.ts`, MP-38).
 * - CENÁRIO DO MOLDA (MP-38, 29/12/2026): o mundo que abre um cenário do Molda anda no chão do
 *   cenário (o `importedScene` do motor), sem grade, sem as quatro paredes dos limites (com o cenário
 *   o motor não prende a pessoa neles) e com a água e a queda do cenário. O chão do mapa é o do
 *   cenário, lido dos arquivos dele pelo MESMO leitor do Jogo 3D (`moldaScenePieces`): o
 *   `terreno-<hash>` e os `map-chao-…` levam as malhas e as placas do cenário. A foto confere que o
 *   mundo abriu o MESMO cenário (os `loadScene` anotados) e mede as pontes, as fogueiras e o centro
 *   no chão do motor; as telas conferem o mundo pelas 65 × 65 amostras da foto (`terrainCheck`).
 */
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations/content-fingerprint'
import {
  type CollisionAsset,
  compileCollisionMap,
  type EntityDefinition,
  type EntityInstance,
  encodePackedMillimetres,
  encodePackedTrimesh,
  estimateRuleCost,
  MULTIPLAYER_LIMITS_V1,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { z } from 'zod'
import {
  type MoldaSceneCollision,
  moldaSceneBudgetMessage,
  moldaScenePieces,
} from '../multiplayer/moldaScene'
import {
  BRIDGE_LIFT,
  type World3dBridgeDeck,
  world3dBridgeDeck,
  world3dBridgeTriangles,
} from './multiplayerBridge'
import {
  WORLD_3D_BRIDGE_MAX,
  WORLD_3D_CAMPFIRE_MAX,
  WORLD_3D_FIELD_MAX_SEG,
  WORLD_3D_SCENE_CALLS_MAX,
  type World3dPhotoMeasures,
} from './multiplayerField'
import type { World3dSceneWaterPlan } from './multiplayerSceneWater'
import {
  WORLD_3D_TILE_CELLS,
  type World3dTerrainField,
  type World3dTerrainTile,
  world3dFieldHeight,
  world3dTerrainTiles,
  world3dTileHeights,
  world3dTileSamples,
} from './multiplayerTerrain'
import {
  WORLD_3D_WATER_PREFIX,
  WORLD_3D_WATER_RESCUE_DEPTH,
  type World3dWaterPlan,
  world3dWaterAction,
  world3dWaterBodies,
  world3dWaterField,
  world3dWaterPlan,
} from './multiplayerWater'
import type {
  World3dCollisionMapExport,
  World3dMapCollider,
  World3dTerrainSamples,
} from './runtimeContract'

/** A foto do motor com a medida do script da foto (o chão, as fogueiras e as pontes). */
export type World3dMapPhoto = World3dCollisionMapExport & World3dPhotoMeasures

export const WORLD_3D_MAP_VERSION = 1

import { isWorld3dMapDefinition, WORLD_3D_TERRAIN_PREFIX } from './multiplayerMapIds'

export {
  isWorld3dMapDefinition,
  WORLD_3D_TERRAIN_PREFIX,
  world3dMapHashOf,
} from './multiplayerMapIds'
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
  | 'MAP_TERRAIN_DETAIL_EXCEEDED'
  | 'MAP_SCENE_MISMATCH'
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
  /**
   * Só no chão em placas (lote D) e no cenário do Molda (MP-38): as 65 x 65 amostras da foto, para
   * a tela conferir que abriu o mesmo mundo (no mapa de uma placa só, a conferência usa a própria
   * placa).
   */
  readonly terrainCheck?: World3dTerrainSamples
  /** Só com o cenário do Molda: o nome do cenário no projeto e o hash das peças do chão dele. */
  readonly scene?: { readonly id: string; readonly hash: string }
}

/** O cenário do Molda que o compilador leu do projeto (o `loadScene` do código). */
export interface World3dMapScene {
  /** O nome do cenário no projeto (o texto do `loadScene`). */
  readonly id: string
  readonly name: string | null
  /** O que o leitor da cena devolveu (`readMoldaSceneCollision`). */
  readonly collision: MoldaSceneCollision
}

export type World3dMapResult =
  | {
      readonly ok: true
      readonly map: World3dPublishedMap
      /** A água que entra nas regras (só quando o chão desce mais de 1,1 m abaixo dela). */
      readonly water?: World3dWaterPlan
      /** Com o cenário do Molda: a água e a queda do cenário (`multiplayerSceneWater.ts`). */
      readonly sceneWater?: World3dSceneWaterPlan
      /** As instâncias paradas do chão do mapa (o cenário e as pontes). */
      readonly groundInstances?: readonly {
        readonly entityId: number
        readonly generation: number
      }[]
    }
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
  /** O cenário do Molda do código (MP-38): o chão do mapa é o dele. */
  readonly scene?: World3dMapScene
}

type Box = { center: [number, number, number]; halfExtents: [number, number, number] }

const limits = MULTIPLAYER_LIMITS_V1
const number = z.number().finite()
const snapshotSchema = z
  .object({
    version: z.literal(1),
    // Com o cenário do Molda o mundo tem o tamanho do cenário (até 8 km de base no Molda).
    worldSize: number.min(40).max(16_384),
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
    field: z
      .object({
        seg: number.int().min(1).max(WORLD_3D_FIELD_MAX_SEG),
        heights: z.array(number).max((WORLD_3D_FIELD_MAX_SEG + 1) ** 2),
      })
      .strict()
      .optional(),
    campfires: z
      .array(z.object({ x: number, z: number, ground: number.optional() }).strict())
      .max(WORLD_3D_CAMPFIRE_MAX)
      .optional(),
    bridges: z
      .array(
        z
          .object({
            x1: number,
            z1: number,
            x2: number,
            z2: number,
            w: number,
            ground1: number.optional(),
            ground2: number.optional(),
          })
          .strict(),
      )
      .max(WORLD_3D_BRIDGE_MAX)
      .optional(),
    scenes: z.array(z.string().max(200)).max(WORLD_3D_SCENE_CALLS_MAX).optional(),
    originGround: number.optional(),
  })
  .strict()
  .refine(
    (map) =>
      (map.scene === 'molda' || map.worldSize <= 600) &&
      map.terrain.heights.length === map.terrain.rows * map.terrain.columns &&
      map.terrain.sizeX === map.worldSize &&
      map.terrain.sizeZ === map.worldSize &&
      map.bounds.minX < map.bounds.maxX &&
      map.bounds.minZ < map.bounds.maxZ &&
      map.bounds.minX >= -map.worldSize / 2 &&
      map.bounds.maxX <= map.worldSize / 2 &&
      map.bounds.minZ >= -map.worldSize / 2 &&
      map.bounds.maxZ <= map.worldSize / 2 &&
      (!map.field || map.field.heights.length === (map.field.seg + 1) ** 2),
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

function obstacleBoxes(map: World3dCollisionMapExport, walls = true): Box[] {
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
  // Com o cenário do Molda o motor não prende a pessoa nos limites: sem as quatro paredes.
  if (!walls) return boxes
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

function unwrap(input: unknown): World3dMapPhoto | World3dMapIssue {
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
  if (exported.scene === 'molda' || options.scene) return compileSceneMap(exported, options)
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
  // A grade em que o motor anda (lote D): sem ela, a precisão do chão não pode ser garantida.
  const field = exported.field ? fieldOf(exported) : null
  if (!field) {
    return refuse(
      issue(
        'MAP_INVALID',
        'O chão deste mundo não foi medido na grade em que o personagem anda.',
        'Abra o mundo de novo para ele ser medido outra vez.',
      ),
    )
  }
  const groundAt = (x: number, z: number) => world3dFieldHeight(field, exported.worldSize, x, z)
  const waterLevel = exported.waterLevel
  // A ponte (MP-38, 28/12/2026): o tabuleiro em arco vira uma malha parada no kernel, sobre a água
  // ou não (`multiplayerBridge.ts`). Antes, sobre a água ela era recusada; fora dela, a partida não
  // a tinha.
  const bridgeMeshes = (exported.bridges ?? []).flatMap((bridge) => {
    const mesh = encodePackedTrimesh(world3dBridgeTriangles(world3dBridgeDeck(bridge, groundAt)))
    return mesh ? [mesh] : []
  })
  const bridgeEntities = Math.ceil(bridgeMeshes.length / limits.maxTemplateColliders)
  const bridgeBytes = bridgeMeshes.reduce(
    (sum, mesh) =>
      sum +
      limits.trimeshGeometryBaseBytes +
      mesh.vertexCount * limits.trimeshGeometryVertexBytes +
      mesh.triangleCount * limits.trimeshGeometryTriangleBytes,
    0,
  )
  // Só quando o chão desce mais de 1,1 m abaixo da água um resgate é possível.
  const water =
    waterLevel !== null &&
    field.heights.some((height) => height < waterLevel - WORLD_3D_WATER_RESCUE_DEPTH)
      ? world3dWaterPlan(waterLevel, exported.campfires ?? [], groundAt)
      : undefined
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
  // Grade de 64 células (ou divisor de 64): as amostras da foto já são os vértices do motor e o
  // mapa sai de uma placa só, como antes do lote D. Senão, placas na grade do motor.
  const legacy = WORLD_3D_TILE_CELLS % field.seg === 0
  const tiles = legacy ? [] : world3dTerrainTiles(field)
  const tileCount = legacy ? 1 : tiles.length
  const terrainEntities = Math.ceil(tileCount / limits.maxTemplateColliders)
  // O terreno ocupa um colisor por placa; as caixas vão de 16 em 16 por entidade.
  const colliders = unique.size + tileCount + bridgeMeshes.length
  const entities =
    Math.ceil(unique.size / limits.maxTemplateColliders) + terrainEntities + bridgeEntities
  const heightBytes = legacy
    ? limits.heightfieldGeometryBaseBytes +
      terrain.rows * terrain.columns * limits.heightfieldGeometrySampleBytes
    : tiles.reduce(
        (sum, tile) =>
          sum +
          limits.heightfieldGeometryBaseBytes +
          world3dTileSamples(tile) * limits.heightfieldGeometrySampleBytes,
        0,
      )
  const geometryBytes = heightBytes + unique.size * limits.primitiveGeometryByteBudget + bridgeBytes
  const detail = legacy ? null : detailedWorld3dCell(field, tiles, exported.worldSize)
  const detailWhere = detail ? ` perto de x ${detail.x}, z ${detail.z}` : ''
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
      !legacy && heightBytes > geometryBudget / 2
        ? terrainDetailIssue(detail, detailWhere)
        : issue(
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
    firstEntityId: options.firstEntityId + terrainEntities,
    colliderBudget: colliderBudget - tileCount - bridgeMeshes.length,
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
  const ground = legacy
    ? await legacyGround(exported, compiled.value.geometryHash)
    : await tiledGround(exported, field, tiles, compiled.value.geometryHash)
  const groundInstances: EntityInstance[] = ground.entities.map((definition, index) => ({
    entityId: options.firstEntityId + index,
    generation: 1,
    definitionId: definition.id,
    ownerSlot: null,
    position: [0, 0, 0],
    rotation: [0, 0, 0, 1],
    fields: [],
    playerBinding: false,
  }))
  const bridge = await bridgeGround(
    bridgeMeshes,
    [...groundInstances, ...compiled.value.initialState].reduce(
      (max, entity) => Math.max(max, entity.entityId),
      options.firstEntityId + terrainEntities - 1,
    ) + 1,
  )
  const map: World3dPublishedMap = {
    version: 1,
    engineId: 'world-3d',
    terrainHash: ground.terrainHash,
    geometryHash: compiled.value.geometryHash,
    worldSize: exported.worldSize,
    bounds: { ...exported.bounds },
    assets: [...ground.assets, ...compiled.value.assets, ...bridge.assets],
    entities: [...ground.entities, ...compiled.value.entities, ...bridge.entities],
    initialState: [...groundInstances, ...compiled.value.initialState, ...bridge.instances],
    budget: { colliders, entities, geometryBytes },
    colliders: exported.colliders.map((collider) => ({ ...collider })),
    ...(legacy
      ? {}
      : {
          terrainCheck: {
            rows: terrain.rows,
            columns: terrain.columns,
            heights: [...terrain.heights],
            sizeX: terrain.sizeX,
            sizeZ: terrain.sizeZ,
          },
        }),
  }
  return Object.freeze({
    ok: true,
    map: deepFreeze(JSON.parse(JSON.stringify(map))),
    ...(water ? { water: deepFreeze(JSON.parse(JSON.stringify(water))) } : {}),
  })
}

/**
 * O mapa do mundo que abriu um cenário do Molda (MP-38, 29/12/2026): o chão é o do cenário (as
 * peças do mesmo leitor do Jogo 3D), os obstáculos e as pontes são os do mundo, sem as paredes dos
 * limites (com o cenário o motor não prende a pessoa neles). A foto tem de ter aberto o MESMO
 * cenário que o código pede.
 */
async function compileSceneMap(
  exported: World3dMapPhoto,
  options: World3dMapOptions,
): Promise<World3dMapResult> {
  const scene = options.scene
  if (!scene)
    return refuse(
      issue(
        'MAP_SCENE_UNSUPPORTED',
        'Este mundo abriu um cenário do Molda que não está no código como o bloco de cenário com o nome fixo.',
        'Para jogar junto, use o bloco de cenário com o cenário escolhido na lista. O original foi preservado.',
      ),
    )
  const named = scene.name ? ` "${scene.name}"` : ''
  if (exported.scene !== 'molda')
    return refuse(
      issue(
        'MAP_SCENE_MISMATCH',
        `O mundo não abriu o cenário do Molda${named} na foto do mapa.`,
        'Rode o mundo uma vez para conferir que o cenário abre; se ele não abrir, traga o cenário do Molda de novo. O original foi preservado.',
      ),
    )
  const asked = exported.scenes ?? []
  if (!asked.length || asked.some((id) => id !== scene.id))
    return refuse(
      issue(
        'MAP_SCENE_MISMATCH',
        `O mundo abriu um cenário diferente do cenário do Molda${named} que o código pede.`,
        'Para jogar junto, use um cenário só, com o nome fixo no bloco de cenário. O original foi preservado.',
      ),
    )
  const originGround = exported.originGround
  if (originGround === undefined || (exported.campfires ?? []).some((f) => f.ground === undefined))
    return refuse(
      issue(
        'MAP_INVALID',
        'O chão do cenário não foi medido na foto do mapa.',
        'Abra o mundo de novo para ele ser medido outra vez.',
      ),
    )
  const pieces = moldaScenePieces(scene.collision)
  if (!pieces.meshes.length && !pieces.plates.length)
    return refuse(
      issue(
        'MAP_INVALID',
        `O cenário do Molda${named} não tem chão nem paredes para a partida.`,
        'No Molda, ponha colisão no terreno ou nos objetos em que os jogadores andam. O original foi preservado.',
      ),
    )
  // As pontes do mundo: as pontas no chão que o motor leu quando a ponte foi montada.
  const decks: World3dBridgeDeck[] = []
  for (const bridge of exported.bridges ?? []) {
    if (bridge.ground1 === undefined || bridge.ground2 === undefined)
      return refuse(
        issue(
          'MAP_INVALID',
          'A ponte do mundo não foi medida na foto do mapa.',
          'Abra o mundo de novo para ele ser medido outra vez.',
        ),
      )
    const deck = world3dBridgeDeck(bridge, () => 0)
    decks.push({ ...deck, y1: bridge.ground1 + BRIDGE_LIFT, y2: bridge.ground2 + BRIDGE_LIFT })
  }
  const bridgeMeshes = decks.flatMap((deck) => {
    const mesh = encodePackedTrimesh(world3dBridgeTriangles(deck))
    return mesh ? [mesh] : []
  })
  const colliderBudget = Math.max(
    0,
    Math.min(limits.maxColliders, options.colliderBudget ?? limits.maxColliders),
  )
  const entityBudget = Math.max(0, options.entityBudget ?? limits.maxEntities)
  const geometryBudget = Math.max(0, options.geometryBudget ?? limits.maxCollisionGeometryBytes)
  const densest = densestWorld3dCell(exported.colliders, exported.worldSize)
  const where = densest ? ` perto de x ${densest.x}, z ${densest.z}` : ''
  const boxes = obstacleBoxes(exported, false)
  const unique = new Map(boxes.map((box) => [canonicalJson(box), box]))
  const groundColliders = pieces.meshes.length + pieces.plates.length
  const groundEntities = Math.ceil(groundColliders / limits.maxTemplateColliders)
  const bridgeEntities = Math.ceil(bridgeMeshes.length / limits.maxTemplateColliders)
  const meshBytes = (mesh: { vertexCount: number; triangleCount: number }) =>
    limits.trimeshGeometryBaseBytes +
    mesh.vertexCount * limits.trimeshGeometryVertexBytes +
    mesh.triangleCount * limits.trimeshGeometryTriangleBytes
  const groundBytes =
    pieces.meshes.reduce((sum, mesh) => sum + meshBytes(mesh), 0) +
    pieces.plates.reduce(
      (sum, plate) =>
        sum +
        limits.heightfieldGeometryBaseBytes +
        plate.rows * plate.columns * limits.heightfieldGeometrySampleBytes,
      0,
    )
  const bridgeBytes = bridgeMeshes.reduce((sum, mesh) => sum + meshBytes(mesh), 0)
  const colliders = unique.size + groundColliders + bridgeMeshes.length
  const entities =
    Math.ceil(unique.size / limits.maxTemplateColliders) + groundEntities + bridgeEntities
  const geometryBytes = groundBytes + unique.size * limits.primitiveGeometryByteBudget + bridgeBytes
  const issues: World3dMapIssue[] = []
  const sceneIssue = (code: World3dMapIssueCode) =>
    issue(code, moldaSceneBudgetMessage(scene.name, scene.collision, pieces), '', null)
  if (colliders > colliderBudget)
    issues.push(
      groundColliders > unique.size
        ? sceneIssue('MAP_COLLIDERS_EXCEEDED')
        : issue(
            'MAP_COLLIDERS_EXCEEDED',
            `O mundo tem obstáculos demais para jogar junto: ${colliders} de ${colliderBudget}.`,
            `Tire algumas árvores, casas ou objetos${where} (a parte mais cheia do mundo).`,
            densest,
          ),
    )
  if (entities > entityBudget)
    issues.push(
      issue(
        'MAP_ENTITIES_EXCEEDED',
        `O mapa e as regras passam do limite de coisas na partida: ${entities} de ${entityBudget}.`,
        `Tire obstáculos${where} ou diminua quantas coisas as regras podem criar.`,
        densest,
      ),
    )
  if (geometryBytes > geometryBudget)
    issues.push(
      groundBytes > geometryBudget / 2
        ? sceneIssue('MAP_GEOMETRY_EXCEEDED')
        : issue(
            'MAP_GEOMETRY_EXCEEDED',
            'O formato do mundo ficou grande demais para jogar junto.',
            `Tire obstáculos${where} ou use um cenário menor.`,
            densest,
          ),
    )
  if (issues.length) return refuse(...issues)

  const compiled = await compileCollisionMap({
    dimension: '3d',
    boxes: [...unique.values()],
    firstEntityId: options.firstEntityId + groundEntities,
    colliderBudget: colliderBudget - groundColliders - bridgeMeshes.length,
  })
  if (!compiled.ok)
    return refuse(
      issue(
        compiled.diagnostics.some((d) => d.code === 'RULES_BUDGET_EXCEEDED')
          ? 'MAP_COLLIDERS_EXCEEDED'
          : 'MAP_INVALID',
        'O mapa deste mundo não coube no jogo junto.',
        `Tire algumas árvores, casas ou objetos${where} ou use um cenário menor.`,
        densest,
      ),
    )
  const ground = await sceneGround(exported, pieces, compiled.value.geometryHash)
  const groundInstances: EntityInstance[] = ground.entities.map((definition, index) => ({
    entityId: options.firstEntityId + index,
    generation: 1,
    definitionId: definition.id,
    ownerSlot: null,
    position: [0, 0, 0],
    rotation: [0, 0, 0, 1],
    fields: [],
    playerBinding: false,
  }))
  const bridge = await bridgeGround(
    bridgeMeshes,
    [...groundInstances, ...compiled.value.initialState].reduce(
      (max, entity) => Math.max(max, entity.entityId),
      options.firstEntityId + groundEntities - 1,
    ) + 1,
  )
  const { terrain } = exported
  const map: World3dPublishedMap = {
    version: 1,
    engineId: 'world-3d',
    terrainHash: ground.terrainHash,
    geometryHash: compiled.value.geometryHash,
    worldSize: exported.worldSize,
    bounds: { ...exported.bounds },
    assets: [...ground.assets, ...compiled.value.assets, ...bridge.assets],
    entities: [...ground.entities, ...compiled.value.entities, ...bridge.entities],
    initialState: [...groundInstances, ...compiled.value.initialState, ...bridge.instances],
    budget: { colliders, entities, geometryBytes },
    colliders: exported.colliders.map((collider) => ({ ...collider })),
    terrainCheck: {
      rows: terrain.rows,
      columns: terrain.columns,
      heights: [...terrain.heights],
      sizeX: terrain.sizeX,
      sizeZ: terrain.sizeZ,
    },
    scene: { id: scene.id, hash: ground.sceneHash },
  }
  const { world3dSceneWaterPlan } = await import('./multiplayerSceneWater')
  const sceneWater = world3dSceneWaterPlan({
    aguas: scene.collision.aguas ?? [],
    limiteInferior: scene.collision.limiteInferior ?? null,
    campfires: (exported.campfires ?? []).map((fire) => ({
      x: fire.x,
      z: fire.z,
      ground: fire.ground!,
    })),
    originGround,
  })
  return Object.freeze({
    ok: true,
    map: deepFreeze(JSON.parse(JSON.stringify(map))),
    sceneWater: deepFreeze(JSON.parse(JSON.stringify(sceneWater))),
    groundInstances: deepFreeze(
      [...groundInstances, ...bridge.instances].map((instance) => ({
        entityId: instance.entityId,
        generation: instance.generation,
      })),
    ),
  })
}

/**
 * O chão do cenário no mapa: as malhas e as placas do leitor (`moldaScenePieces`), até 16 por corpo
 * parado; o primeiro é o `terreno-<hash>` (o que a ponte de réplicas confere), os outros
 * `map-chao-…`. O hash cobre as peças, os limites e os obstáculos.
 */
async function sceneGround(
  exported: World3dMapPhoto,
  pieces: ReturnType<typeof moldaScenePieces>,
  geometryHash: string,
): Promise<Ground & { readonly sceneHash: string }> {
  const sceneHash = await sha256Hex(
    canonicalJson({ version: 1, meshes: pieces.meshes, plates: pieces.plates }),
  )
  const terrainHash = await sha256Hex(
    canonicalJson({
      version: WORLD_3D_MAP_VERSION,
      engineId: 'world-3d',
      scene: sceneHash,
      size: [exported.worldSize, exported.worldSize],
      bounds: exported.bounds,
      geometryHash,
    }),
  )
  const terrainId = `${WORLD_3D_TERRAIN_PREFIX}${terrainHash.slice(0, 40)}`
  const assets: CollisionAsset[] = [
    ...pieces.meshes.map(
      (mesh, index): CollisionAsset => ({
        kind: 'packed-trimesh',
        id: `${terrainId}-malha-${index}`,
        ...mesh,
      }),
    ),
    ...pieces.plates.map(
      (plate, index): CollisionAsset => ({
        kind: 'packed-heightfield',
        id: `${terrainId}-placa-${index}`,
        rows: plate.rows,
        columns: plate.columns,
        scale: [...plate.scale],
        millimetres: plate.millimetres,
      }),
    ),
  ]
  const attachments = [
    ...pieces.meshes.map((_, index) => ({
      assetId: `${terrainId}-malha-${index}`,
      position: [0, 0, 0] as [number, number, number],
    })),
    ...pieces.plates.map((plate, index) => ({
      assetId: `${terrainId}-placa-${index}`,
      position: [...plate.position] as [number, number, number],
    })),
  ]
  const entities: EntityDefinition[] = []
  for (let start = 0; start < attachments.length; start += limits.maxTemplateColliders) {
    const index = entities.length
    entities.push({
      id: index === 0 ? terrainId : `map-chao-${terrainHash.slice(0, 16)}-${index}`,
      owner: 'world',
      bodyKind: 'static',
      controller: 'none',
      maxInstances: 1,
      fields: [],
      colliders: attachments.slice(start, start + limits.maxTemplateColliders).map((a, i) => ({
        id: `collider-${String(i).padStart(2, '0')}`,
        assetId: a.assetId,
        position: a.position,
        rotation: [0, 0, 0, 1],
      })),
      physics: { ...PHYSICS },
    })
  }
  return { terrainHash, sceneHash, assets, entities }
}

/** A grade da foto, conferida contra as 65 x 65 amostras do mesmo motor (a menos de 6 mm). */
function fieldOf(photo: World3dMapPhoto): World3dTerrainField | null {
  const field = photo.field
  if (!field || field.heights.length !== (field.seg + 1) ** 2) return null
  const { terrain, worldSize } = photo
  if (terrain.sizeX !== worldSize || terrain.sizeZ !== worldSize) return null
  for (let row = 0; row < terrain.rows; row++)
    for (let column = 0; column < terrain.columns; column++) {
      const x = -worldSize / 2 + (worldSize * column) / (terrain.columns - 1)
      const z = -worldSize / 2 + (worldSize * row) / (terrain.rows - 1)
      const seen = terrain.heights[row * terrain.columns + column]!
      // A foto arredonda ao centímetro (5 mm) e a grade ao milímetro (0,5 mm).
      if (Math.abs(world3dFieldHeight(field, worldSize, x, z) - seen) > 0.0056) return null
    }
  return { seg: field.seg, heights: field.heights }
}

/** O quadro de 80 m onde o chão pede mais amostras (onde os morros têm mais detalhe). */
export function detailedWorld3dCell(
  field: World3dTerrainField,
  tiles: readonly World3dTerrainTile[],
  worldSize: number,
): World3dMapLocation | null {
  const step = worldSize / field.seg
  const half = worldSize / 2
  const counts = new Map<string, { column: number; row: number; count: number }>()
  for (const tile of tiles) {
    // Cada vértice do kernel da placa conta no quadro onde cai.
    for (let col = tile.x0; col <= tile.x0 + tile.w; col += tile.k)
      for (let row = tile.z0; row <= tile.z0 + tile.h; row += tile.k) {
        const column = Math.min(
          Math.floor(worldSize / WORLD_3D_MAP_CELL),
          Math.max(0, Math.floor((col * step) / WORLD_3D_MAP_CELL)),
        )
        const line = Math.min(
          Math.floor(worldSize / WORLD_3D_MAP_CELL),
          Math.max(0, Math.floor((row * step) / WORLD_3D_MAP_CELL)),
        )
        const key = `${column}:${line}`
        const slot = counts.get(key) ?? { column, row: line, count: 0 }
        slot.count++
        counts.set(key, slot)
      }
  }
  let best: { column: number; row: number; count: number } | null = null
  for (const slot of counts.values())
    if (
      !best ||
      slot.count > best.count ||
      (slot.count === best.count &&
        (slot.row < best.row || (slot.row === best.row && slot.column < best.column)))
    )
      best = slot
  if (!best) return null
  const centerOf = (index: number) =>
    Math.round(Math.min(half, -half + (index + 0.5) * WORLD_3D_MAP_CELL))
  return Object.freeze({
    x: centerOf(best.column),
    z: centerOf(best.row),
    cell: Object.freeze({ column: best.column, row: best.row }),
  })
}

function terrainDetailIssue(place: World3dMapLocation | null, where: string): World3dMapIssue {
  return issue(
    'MAP_TERRAIN_DETAIL_EXCEEDED',
    'O chão deste mundo tem morros demais para o jogo junto medir com a mesma precisão do jogo sozinho.',
    `Deixe o chão mais liso${where} (menos morros ou morros mais largos no bloco do terreno) ou use um mundo menor. O original foi preservado.`,
    place,
  )
}

type Ground = {
  readonly terrainHash: string
  readonly assets: CollisionAsset[]
  readonly entities: EntityDefinition[]
}

/** Uma placa só, das 65 x 65 amostras da foto (os mesmos bytes e hash de antes do lote D). */
async function legacyGround(exported: World3dMapPhoto, geometryHash: string): Promise<Ground> {
  const { terrain } = exported
  const heights = kernelHeights(terrain)
  const terrainHash = await sha256Hex(
    canonicalJson({
      version: WORLD_3D_MAP_VERSION,
      engineId: 'world-3d',
      heightfield: { rows: terrain.columns, columns: terrain.rows, heights },
      size: [terrain.sizeX, terrain.sizeZ],
      bounds: exported.bounds,
      geometryHash,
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
  return {
    terrainHash,
    assets: [field],
    entities: [
      {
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
      },
    ],
  }
}

/**
 * As placas da grade do motor, em heightfield empacotado (milímetros num texto: os números das
 * regras custam 24 bytes cada no contrato). Até 16 placas por corpo estático: o primeiro é o
 * `terreno-<hash>` (o que a ponte confere), os outros `map-chao-…`.
 */
async function tiledGround(
  exported: World3dMapPhoto,
  field: World3dTerrainField,
  tiles: readonly World3dTerrainTile[],
  geometryHash: string,
): Promise<Ground> {
  const world = exported.worldSize
  const step = world / field.seg
  const plates = tiles.map((tile) => ({
    // O heightfield do kernel tem as linhas ao longo de z e as colunas ao longo de x (as amostras
    // vão coluna por coluna); na placa única de 65 x 65 isso não aparecia (medido no lote D).
    rows: tile.h / tile.k + 1,
    columns: tile.w / tile.k + 1,
    scale: [mm(tile.w * step), 1, mm(tile.h * step)] as [number, number, number],
    position: [
      mm(-world / 2 + (tile.x0 + tile.w / 2) * step),
      0,
      mm(-world / 2 + (tile.z0 + tile.h / 2) * step),
    ] as [number, number, number],
    millimetres: encodePackedMillimetres(world3dTileHeights(field, tile)),
  }))
  const terrainHash = await sha256Hex(
    canonicalJson({
      version: WORLD_3D_MAP_VERSION,
      engineId: 'world-3d',
      field: { seg: field.seg, plates },
      size: [world, world],
      bounds: exported.bounds,
      geometryHash,
    }),
  )
  const terrainId = `${WORLD_3D_TERRAIN_PREFIX}${terrainHash.slice(0, 40)}`
  const assets: CollisionAsset[] = plates.map((plate, index) => ({
    kind: 'packed-heightfield',
    id: `${terrainId}-placa-${index}`,
    rows: plate.rows,
    columns: plate.columns,
    scale: plate.scale,
    millimetres: plate.millimetres,
  }))
  const entities: EntityDefinition[] = []
  for (let start = 0; start < plates.length; start += limits.maxTemplateColliders) {
    const index = entities.length
    entities.push({
      id: index === 0 ? terrainId : `map-chao-${terrainHash.slice(0, 16)}-${index}`,
      owner: 'world',
      bodyKind: 'static',
      controller: 'none',
      maxInstances: 1,
      fields: [],
      colliders: plates.slice(start, start + limits.maxTemplateColliders).map((plate, i) => ({
        id: `collider-${String(i).padStart(2, '0')}`,
        assetId: assets[start + i]!.id,
        position: plate.position,
        rotation: [0, 0, 0, 1],
      })),
      physics: { ...PHYSICS },
    })
  }
  return { terrainHash, assets, entities }
}

/**
 * As pontes (MP-38): uma malha por ponte, até 16 por corpo parado `map-ponte-<hash>-<n>` (o
 * prefixo `map-` é do mapa: a apresentação não as desenha, o próprio motor desenha a ponte).
 */
async function bridgeGround(
  meshes: readonly ReturnType<typeof encodePackedTrimesh>[],
  firstEntityId: number,
): Promise<{
  readonly assets: CollisionAsset[]
  readonly entities: EntityDefinition[]
  readonly instances: EntityInstance[]
}> {
  const present = meshes.filter((mesh) => mesh !== null)
  if (!present.length) return { assets: [], entities: [], instances: [] }
  const hash = (await sha256Hex(canonicalJson({ version: 1, bridges: present }))).slice(0, 16)
  const assets: CollisionAsset[] = present.map((mesh, index) => ({
    kind: 'packed-trimesh',
    id: `map-ponte-${hash}-malha-${index}`,
    ...mesh,
  }))
  const entities: EntityDefinition[] = []
  for (let start = 0; start < assets.length; start += limits.maxTemplateColliders)
    entities.push({
      id: `map-ponte-${hash}-${entities.length}`,
      owner: 'world',
      bodyKind: 'static',
      controller: 'none',
      maxInstances: 1,
      fields: [],
      colliders: assets.slice(start, start + limits.maxTemplateColliders).map((asset, i) => ({
        id: `collider-${String(i).padStart(2, '0')}`,
        assetId: asset.id,
        position: [0, 0, 0],
        rotation: [0, 0, 0, 1],
      })),
      physics: { ...PHYSICS },
    })
  const instances: EntityInstance[] = entities.map((definition, index) => ({
    entityId: firstEntityId + index,
    generation: 1,
    definitionId: definition.id,
    ownerSlot: null,
    position: [0, 0, 0],
    rotation: [0, 0, 0, 1],
    fields: [],
    playerBinding: false,
  }))
  return { assets, entities, instances }
}

export type World3dRulesResult =
  | { readonly ok: true; readonly rules: RulesArtifact; readonly map: World3dPublishedMap }
  | { readonly ok: false; readonly issues: readonly World3dMapIssue[] }

/**
 * As regras da partida com o mapa publicado: as entidades do mapa entram DEPOIS das das regras,
 * com ids depois do maior id do estado inicial, e o orçamento do mapa é o que as regras deixam.
 * O resultado passa pelo validador do Core.
 */
export async function withWorld3dMap(
  rules: unknown,
  input: unknown,
  scene?: World3dMapScene,
): Promise<World3dRulesResult> {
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
  // A água também tem nome reservado: a ação do resgate e o campo da fogueira tocada.
  if (
    base.actions.some((action) => action.id.startsWith(WORLD_3D_WATER_PREFIX)) ||
    base.entities.some((definition) =>
      definition.fields.some((field) => field.id.startsWith(WORLD_3D_WATER_PREFIX)),
    )
  ) {
    return refuse(
      issue(
        'MAP_INVALID',
        'Estas regras usam um nome reservado à água do mundo (agua-).',
        'Troque o nome da ação ou do campo que começa com agua- e compile de novo.',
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
    ...(scene ? { scene } : {}),
  })
  if (!compiled.ok) return compiled
  if (compiled.sceneWater) return withSceneWater(base, compiled.map, compiled)
  const { map, water } = compiled
  // A água (lote D): o resgate a 1,1 m de fundura, para os corpos dinâmicos dos jogadores.
  const bodies = water ? world3dWaterBodies(base.entities, base.assets) : []
  const rescued = new Set(bodies.map((body) => body.definition.id))
  const withField = water !== undefined && water.campfires.length > 0
  const ruleEntities = base.entities.map((definition) =>
    withField && rescued.has(definition.id)
      ? { ...definition, fields: [...definition.fields, world3dWaterField(water.campfires.length)] }
      : definition,
  )
  const actions =
    water && bodies.length ? [...base.actions, world3dWaterAction(water, bodies)] : base.actions
  const merged = {
    ...base,
    actions,
    entities: [...ruleEntities, ...map.entities],
    assets: [...base.assets, ...map.assets],
    initialState: {
      ...base.initialState,
      entities: [...base.initialState.entities, ...map.initialState],
    },
  }
  const checked = validateRules(JSON.parse(JSON.stringify(merged)))
  if (!checked.ok) {
    const budget = checked.diagnostics.some((d) => d.code === 'RULES_BUDGET_EXCEEDED')
    // O chão em placas é quem mais pesa nas regras: a recusa aponta onde ele tem mais detalhe.
    if (budget && map.terrainCheck) {
      const photo = unwrap(input)
      const field = 'code' in photo ? null : fieldOf(photo)
      const place = field
        ? detailedWorld3dCell(field, world3dTerrainTiles(field), map.worldSize)
        : null
      return refuse(
        terrainDetailIssue(place, place ? ` perto de x ${place.x}, z ${place.z}` : ''),
      ) as World3dRulesResult
    }
    return refuse(
      issue(
        budget ? 'MAP_GEOMETRY_EXCEEDED' : 'MAP_INVALID',
        'O mapa e as regras juntos não couberam no jogo junto.',
        'Tire obstáculos do mundo ou diminua quantas coisas as regras podem criar.',
        null,
      ),
    ) as World3dRulesResult
  }
  return Object.freeze({ ok: true, rules: checked.value, map })
}

/**
 * As regras com o mapa do cenário do Molda (MP-38): o resgate da água e da queda do cenário
 * (`multiplayerSceneWater.ts`) entra como a água do lote D, com os campos em cada corpo dos
 * jogadores e a regra de tick depois das ações da criança.
 */
async function withSceneWater(
  base: RulesArtifact,
  map: World3dPublishedMap,
  compiled: Extract<World3dMapResult, { ok: true }>,
): Promise<World3dRulesResult> {
  const { world3dSceneWaterAction, world3dSceneWaterFields } = await import(
    './multiplayerSceneWater'
  )
  const plan = compiled.sceneWater!
  const bodies = world3dWaterBodies(base.entities, base.assets)
  const feet = new Map(bodies.map((body) => [body.definition.id, body.foot]))
  const ruleEntities = base.entities.map((definition) => {
    const foot = feet.get(definition.id)
    return foot === undefined
      ? definition
      : { ...definition, fields: [...definition.fields, ...world3dSceneWaterFields(plan, foot)] }
  })
  const actions = bodies.length
    ? [...base.actions, world3dSceneWaterAction(plan, bodies, compiled.groundInstances ?? [])]
    : base.actions
  const merged = {
    ...base,
    actions,
    entities: [...ruleEntities, ...map.entities],
    assets: [...base.assets, ...map.assets],
    initialState: {
      ...base.initialState,
      entities: [...base.initialState.entities, ...map.initialState],
    },
  }
  const checked = validateRules(JSON.parse(JSON.stringify(merged)))
  if (!checked.ok) {
    const budget = checked.diagnostics.some((d) => d.code === 'RULES_BUDGET_EXCEEDED')
    return refuse(
      issue(
        budget ? 'MAP_GEOMETRY_EXCEEDED' : 'MAP_INVALID',
        budget
          ? 'O cenário do Molda, a água dele e as regras juntos não couberam no jogo junto.'
          : 'O mapa do cenário do Molda e as regras juntos não formaram uma partida válida.',
        budget
          ? 'No Molda, simplifique o contorno da água ou a colisão dos objetos pequenos, ou use um cenário menor. O original foi preservado.'
          : 'Confira os blocos do Multiplayer e compile de novo. O original foi preservado.',
        null,
      ),
    ) as World3dRulesResult
  }
  return Object.freeze({ ok: true, rules: checked.value, map })
}

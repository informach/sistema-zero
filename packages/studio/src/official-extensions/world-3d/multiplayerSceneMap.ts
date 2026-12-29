/**
 * O MAPA do Mundo 3D com o cenário do Molda (MP-38, 29/12/2026), à parte de `multiplayerMap.ts`:
 * só carrega quando a foto ou o código trazem um cenário (`compileWorld3dMap` e `withWorld3dMap`
 * o importam sob demanda). No mesmo grafo, ele e o módulo do cenário entrariam nos pedaços que
 * abrem os modos do editor (`initialBundleBudget.test.ts`).
 */
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations/content-fingerprint'
import {
  type CollisionAsset,
  compileCollisionMap,
  type EntityDefinition,
  type EntityInstance,
  encodePackedTrimesh,
  MULTIPLAYER_LIMITS_V1,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import type { MoldaScenePieces } from '../multiplayer/moldaScene'
import {
  BRIDGE_LIFT,
  type World3dBridgeDeck,
  world3dBridgeDeck,
  world3dBridgeTriangles,
} from './multiplayerBridge'
import {
  bridgeGround,
  deepFreeze,
  densestWorld3dCell,
  type Ground,
  issue,
  obstacleBoxes,
  PHYSICS,
  refuse,
  WORLD_3D_MAP_VERSION,
  type World3dMapIssue,
  type World3dMapIssueCode,
  type World3dMapOptions,
  type World3dMapPhoto,
  type World3dMapResult,
  type World3dPublishedMap,
  type World3dRulesResult,
} from './multiplayerMap'
import { WORLD_3D_TERRAIN_PREFIX } from './multiplayerMapIds'
import { world3dWaterBodies } from './multiplayerWater'

const limits = MULTIPLAYER_LIMITS_V1

/**
 * O mapa do mundo que abriu um cenário do Molda (MP-38, 29/12/2026): o chão é o do cenário (as
 * peças do mesmo leitor do Jogo 3D), os obstáculos e as pontes são os do mundo, sem as paredes dos
 * limites (com o cenário o motor não prende a pessoa neles). A foto tem de ter aberto o MESMO
 * cenário que o código pede.
 */
export async function compileSceneMap(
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
  const { moldaSceneBudgetMessage, moldaScenePieces } = await import('../multiplayer/moldaScene')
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
    laminas: scene.collision.laminas ?? [],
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
  pieces: MoldaScenePieces,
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

/**
 * As regras com o mapa do cenário do Molda (MP-38): o resgate da água e da queda do cenário
 * (`multiplayerSceneWater.ts`) entra como a água do lote D, com os campos em cada corpo dos
 * jogadores e a regra de tick depois das ações da criança.
 */
export async function withSceneWater(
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

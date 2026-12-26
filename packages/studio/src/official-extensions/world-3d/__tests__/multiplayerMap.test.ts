import { afterEach, describe, expect, it } from 'bun:test'
import {
  estimateRuleCost,
  MULTIPLAYER_LIMITS_V1,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { decodePackedMillimetres } from '@sistemazero/core/multiplayer/packed-heightfield'
import { compileGame3dAdvancedRules } from '../../multiplayer/adapters/__fixtures__/game3dAdvanced/rules'
import { world3dPhotoMeasure } from '../multiplayerField'
import {
  compileWorld3dMap,
  densestWorld3dCell,
  isWorld3dMapDefinition,
  WORLD_3D_TERRAIN_PREFIX,
  type World3dMapPhoto,
  withWorld3dMap,
  world3dMapHashOf,
} from '../multiplayerMap'
import type { World3dCollisionMapResult } from '../runtimeContract'
import { loadStartedWorld, type WorldApi } from './kitHarness'

/**
 * O mapa publicado do Mundo 3D (MP-38): a foto do motor vira terreno + obstáculos limitados para
 * o kernel, com hash do terreno, recusa localizada fora dos limites e regras juntadas pelo
 * validador do Core.
 */

type Api = WorldApi & {
  scatter(n: number, kind: string): void
  exportCollisionMap(): World3dCollisionMapResult
}

const loaded: Api[] = []
afterEach(() => {
  for (const api of loaded.splice(0)) api.disposeAll()
})

/** A foto com a medida do script da foto (lote D): a grade do chão, as fogueiras e as pontes. */
async function photo(build: (api: Api) => void, world = 120): Promise<World3dMapPhoto> {
  let measure: ReturnType<typeof world3dPhotoMeasure> | null = null
  const { api } = await loadStartedWorld((a) => {
    measure = world3dPhotoMeasure(a)
    a.setup({ style: 'floresta', world })
    build(a as Api)
  })
  loaded.push(api as Api)
  const result = (api as Api).exportCollisionMap()
  if (!result.ok || !measure) throw new Error(result.ok ? 'sem medida' : result.code)
  return (measure as ReturnType<typeof world3dPhotoMeasure>).finish(result.map)
}

/** Um chão de 5 x 5 amostras: a grade do motor é a mesma (4 células, divisor de 64). */
function synthetic(
  colliders: World3dMapPhoto['colliders'],
  extra: Partial<World3dMapPhoto> = {},
): World3dMapPhoto {
  const n = 5
  const heights = Array.from({ length: n * n }, (_, i) => i % n)
  return {
    version: 1,
    worldSize: 400,
    bounds: { minX: -198.5, maxX: 198.5, minZ: -198.5, maxZ: 198.5 },
    terrain: {
      rows: n,
      columns: n,
      heights: Array.from({ length: n * n }, (_, i) => i % n),
      sizeX: 400,
      sizeZ: 400,
    },
    colliders,
    waterLevel: null,
    scene: null,
    field: { seg: n - 1, heights },
    campfires: [],
    bridges: [],
    ...extra,
  }
}

const forest = (count: number, cx: number, cz: number) =>
  Array.from({ length: count }, (_, i) => ({
    x: cx + (i % 25) * 1.5,
    z: cz + Math.floor(i / 25) * 1.5,
    r: 0.6,
    ground: 0,
  }))

describe('Mundo 3D — mapa publicado', () => {
  it('compila o terreno em placas na grade do motor e os obstáculos em chunks de 16', async () => {
    const exported = await photo((a) => a.scatter(60, 'arvores'))
    const result = await compileWorld3dMap(exported, { firstEntityId: 100 })
    if (!result.ok) throw new Error(JSON.stringify(result.issues))
    const { map } = result
    expect(map.terrainHash).toMatch(/^[0-9a-f]{64}$/)
    expect(Object.isFrozen(map)).toBe(true)
    expect(Object.isFrozen(map.entities[0])).toBe(true)
    // 120 m com os morros padrão: a grade do motor tem 100 células (não divide 64).
    const seg = exported.field?.seg ?? 0
    expect(seg).toBe(100)
    const plate = map.assets[0]
    if (plate?.kind !== 'packed-heightfield') throw new Error('sem placa')
    expect(plate.rows).toBeLessThanOrEqual(65)
    expect(plate.columns).toBeLessThanOrEqual(65)
    // A primeira placa começa no canto (−60, −60) com passo de uma célula do motor (1,2 m); o
    // kernel lê as linhas ao longo de x: a amostra (x = 10, z = 3) é o vértice (coluna 10, linha 3).
    const heights = decodePackedMillimetres(plate.millimetres, plate.rows * plate.columns)!
    expect(heights[10 * plate.columns + 3]).toBe(exported.field!.heights[3 * (seg + 1) + 10]!)
    expect(map.terrainCheck?.rows).toBe(65)
    const ground = map.entities[0]
    expect(ground?.id).toBe(`${WORLD_3D_TERRAIN_PREFIX}${map.terrainHash.slice(0, 40)}`)
    expect(map.initialState[0]?.entityId).toBe(100)
    const boxes = exported.colliders.length + 4
    const plates = map.assets.filter((asset) => asset.kind === 'packed-heightfield').length
    expect(map.budget.colliders).toBeLessThanOrEqual(boxes + plates)
    expect(map.entities.length).toBe(map.budget.entities)
    for (const definition of map.entities.slice(1)) {
      expect(definition.id.startsWith('map-')).toBe(true)
      expect(definition.colliders.length).toBeLessThanOrEqual(16)
      expect(isWorld3dMapDefinition(definition.id)).toBe(true)
    }
    expect(map.initialState.map((instance) => instance.entityId)).toEqual(
      map.initialState.map((_, index) => 100 + index),
    )
  })

  it('o mesmo mundo dá o mesmo hash; mudar o chão ou um obstáculo muda o hash', async () => {
    const base = await photo((a) => a.scatter(30, 'arvores'))
    const again = await photo((a) => a.scatter(30, 'arvores'))
    const flat = await photo((a) => {
      a.scatter(30, 'arvores')
      a.flatten(10, 10, 12)
    })
    const hash = async (exported: World3dMapPhoto) => {
      const result = await compileWorld3dMap(exported, { firstEntityId: 1 })
      if (!result.ok) throw new Error('recusado')
      return result.map.terrainHash
    }
    expect(await hash(again)).toBe(await hash(base))
    expect(await hash(flat)).not.toBe(await hash(base))
    const moved = synthetic([{ x: 1, z: 1, r: 0.6, ground: 0 }])
    const other = synthetic([{ x: 1.5, z: 1, r: 0.6, ground: 0 }])
    expect(await hash(moved)).not.toBe(await hash(other))
  })

  it('um mundo de 600 m com morros não cabe com a precisão do motor: recusa com o lugar', async () => {
    // Lote D: antes cabia em 65 x 65 amostras (9 m entre elas, o chão do kernel longe do motor).
    const exported = await photo(() => {}, 600)
    expect(exported.worldSize).toBe(600)
    expect(exported.field?.seg).toBe(320)
    const result = await compileWorld3dMap(exported, { firstEntityId: 1 })
    if (result.ok) throw new Error('deveria recusar')
    const found = result.issues.find((item) => item.code === 'MAP_TERRAIN_DETAIL_EXCEEDED')
    expect(found?.location).not.toBeNull()
    expect(found?.suggestion).toContain(`perto de x ${found?.location?.x}, z ${found?.location?.z}`)
    expect(found?.suggestion).toContain('mundo menor')
  })

  it('obstáculos demais: recusa com o quadro mais cheio e a sugestão', async () => {
    const colliders = [...forest(520, 100, -150), ...forest(10, -150, 100)]
    const result = await compileWorld3dMap(synthetic(colliders), { firstEntityId: 1 })
    if (result.ok) throw new Error('deveria recusar')
    const found = result.issues.find((item) => item.code === 'MAP_COLLIDERS_EXCEEDED')
    expect(found?.location).toEqual({ x: 80, z: -160, cell: { column: 3, row: 0 } })
    expect(found?.suggestion).toContain('x 80, z -160')
    expect(found?.message).toContain(`de ${MULTIPLAYER_LIMITS_V1.maxColliders}`)
    expect(densestWorld3dCell(colliders, 400)).toEqual(found?.location ?? null)
  })

  it('um mundo real cheio demais também é recusado antes da sala', async () => {
    const exported = await photo((a) => a.scatter(900, 'arvores'), 200)
    expect(exported.colliders.length).toBeGreaterThan(MULTIPLAYER_LIMITS_V1.maxColliders)
    const result = await compileWorld3dMap(exported, { firstEntityId: 1 })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues[0]?.location).not.toBeNull()
  })

  it('cenário do Molda, modelos carregando e mundo parado são recusados com o motivo', async () => {
    const molda = await compileWorld3dMap(synthetic([], { scene: 'molda' }), { firstEntityId: 1 })
    expect(molda.ok ? null : molda.issues[0]?.code).toBe('MAP_SCENE_UNSUPPORTED')
    const pending = await compileWorld3dMap(
      { ok: false, code: 'MAP_MODELS_PENDING' },
      { firstEntityId: 1 },
    )
    expect(pending.ok ? null : pending.issues[0]?.code).toBe('MAP_MODELS_PENDING')
    const idle = await compileWorld3dMap({ ok: false, code: 'MAP_NOT_READY' }, { firstEntityId: 1 })
    expect(idle.ok ? null : idle.issues[0]?.code).toBe('MAP_NOT_READY')
  })
})

describe('Mundo 3D — regras com o mapa', () => {
  it('as entidades do mapa entram depois das regras, dentro dos limites que sobram', async () => {
    const { rules } = await compileGame3dAdvancedRules('cooperative', 'a'.repeat(64))
    const parsed = validateRules(rules)
    if (!parsed.ok) throw new Error('regras inválidas')
    const before = estimateRuleCost(parsed.value)
    const exported = await photo((a) => a.scatter(40, 'arvores'))
    const result = await withWorld3dMap(rules, exported)
    if (!result.ok) throw new Error(JSON.stringify(result.issues))
    const after = estimateRuleCost(result.rules)
    expect(after.maxColliders).toBe(before.maxColliders + result.map.budget.colliders)
    expect(after.maxEntities).toBe(before.maxEntities + result.map.budget.entities)
    const maxId = Math.max(...parsed.value.initialState.entities.map((entity) => entity.entityId))
    expect(result.map.initialState[0]?.entityId).toBe(maxId + 1)
    expect(world3dMapHashOf(result.rules)).toBe(result.map.terrainHash.slice(0, 40))
    expect(world3dMapHashOf(rules)).toBeNull()
    const twice = await withWorld3dMap(result.rules, exported)
    expect(twice.ok).toBe(false)
  })

  it('o mapa usa só o que as regras deixam: obstáculos que cabiam sozinhos podem não caber', async () => {
    const { rules } = await compileGame3dAdvancedRules('cooperative', 'a'.repeat(64))
    const parsed = validateRules(rules)
    if (!parsed.ok) throw new Error('regras inválidas')
    const used = estimateRuleCost(parsed.value).maxColliders
    const fits = MULTIPLAYER_LIMITS_V1.maxColliders - 1 - 4
    const alone = await compileWorld3dMap(synthetic(forest(fits, -190, -190)), { firstEntityId: 1 })
    expect(alone.ok).toBe(true)
    const together = await withWorld3dMap(rules, synthetic(forest(fits, -190, -190)))
    expect(used).toBeGreaterThan(0)
    expect(together.ok).toBe(false)
  })
})

describe('Mundo 3D — nomes reservados do mapa', () => {
  it('regras com uma definição "map-…" ou "terreno-…" são recusadas antes de juntar o mapa', async () => {
    const { rules } = await compileGame3dAdvancedRules('cooperative', 'a'.repeat(64))
    const parsed = validateRules(rules)
    if (!parsed.ok) throw new Error('regras inválidas')
    const exported = synthetic([])
    for (const id of ['map-pedra', 'terreno-falso']) {
      const sample = parsed.value.entities.find((definition) => definition.owner === 'world')!
      const tricky = { ...parsed.value, entities: [...parsed.value.entities, { ...sample, id }] }
      expect(validateRules(tricky).ok).toBe(true)
      const result = await withWorld3dMap(tricky, exported)
      expect(result.ok ? null : result.issues[0]?.code).toBe('MAP_INVALID')
    }
  })
})

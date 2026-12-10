import { afterEach, describe, expect, it } from 'bun:test'
import {
  estimateRuleCost,
  MULTIPLAYER_LIMITS_V1,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { compileGame3dAdvancedRules } from '../../multiplayer/adapters/__fixtures__/game3dAdvanced/rules'
import {
  compileWorld3dMap,
  densestWorld3dCell,
  isWorld3dMapDefinition,
  WORLD_3D_TERRAIN_PREFIX,
  withWorld3dMap,
  world3dMapHashOf,
} from '../multiplayerMap'
import type { World3dCollisionMapExport, World3dCollisionMapResult } from '../runtimeContract'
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

async function photo(build: (api: Api) => void, world = 120): Promise<World3dCollisionMapExport> {
  const { api } = await loadStartedWorld((a) => {
    a.setup({ style: 'floresta', world })
    build(a as Api)
  })
  loaded.push(api as Api)
  const result = (api as Api).exportCollisionMap()
  if (!result.ok) throw new Error(result.code)
  return result.map
}

function synthetic(
  colliders: World3dCollisionMapExport['colliders'],
  extra: Partial<World3dCollisionMapExport> = {},
): World3dCollisionMapExport {
  const n = 5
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
  it('compila o terreno em heightfield transposto e os obstáculos em chunks de 16', async () => {
    const exported = await photo((a) => a.scatter(60, 'arvores'))
    const result = await compileWorld3dMap(exported, { firstEntityId: 100 })
    if (!result.ok) throw new Error(JSON.stringify(result.issues))
    const { map } = result
    expect(map.terrainHash).toMatch(/^[0-9a-f]{64}$/)
    expect(Object.isFrozen(map)).toBe(true)
    expect(Object.isFrozen(map.entities[0])).toBe(true)
    const field = map.assets[0]
    if (field?.kind !== 'heightfield') throw new Error('sem terreno')
    expect(field.rows).toBe(65)
    expect(field.columns).toBe(65)
    expect(field.scale).toEqual([120, 1, 120])
    // O kernel lê as linhas ao longo de x: a amostra (x = 10, z = 3) vem da linha 3 da foto.
    expect(field.heights[10 * 65 + 3]).toBe(exported.terrain.heights[3 * 65 + 10] as number)
    const ground = map.entities[0]
    expect(ground?.id).toBe(`${WORLD_3D_TERRAIN_PREFIX}${map.terrainHash.slice(0, 40)}`)
    expect(map.initialState[0]?.entityId).toBe(100)
    const boxes = exported.colliders.length + 4
    expect(map.budget.colliders).toBeLessThanOrEqual(boxes + 1)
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
    const hash = async (exported: World3dCollisionMapExport) => {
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

  it('um mundo de 600 m cabe em 65 x 65 amostras', async () => {
    const exported = await photo(() => {}, 600)
    expect(exported.worldSize).toBe(600)
    const result = await compileWorld3dMap(exported, { firstEntityId: 1 })
    expect(result.ok).toBe(true)
    if (result.ok)
      expect(result.map.assets[0]).toMatchObject({ rows: 65, columns: 65, scale: [600, 1, 600] })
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

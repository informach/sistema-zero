/**
 * Lote D do passo 3 (MP-38): o chão na grade do motor, a água e as recusas com o lugar, sem o
 * kernel (a precisão medida no kernel qualificado está em
 * `multiplayer/adapters/world3dTerrainParity.test.ts`; a água jogada, em `world3dWaterKernel.test.ts`).
 */
import { describe, expect, it } from 'bun:test'
import { createHash } from 'node:crypto'
import { decodePackedMillimetres } from '@sistemazero/core/multiplayer/packed-heightfield'
import { compileGame3dAdvancedRules } from '../../multiplayer/adapters/__fixtures__/game3dAdvanced/rules'
import { compileWorld3dMap, type World3dMapPhoto, withWorld3dMap } from '../multiplayerMap'
import {
  type World3dTerrainField,
  world3dFieldHeight,
  world3dTerrainTiles,
  world3dTileError,
  world3dTileHeights,
} from '../multiplayerTerrain'
import { WORLD_3D_WATER_ACTION, WORLD_3D_WATER_FIELD } from '../multiplayerWater'

const mm = (value: number) => {
  const rounded = Math.round(value * 1000) / 1000
  return rounded === 0 ? 0 : rounded
}
const cm = (value: number) => Math.round(value * 100) / 100

/** Uma foto coerente: a grade do motor de `seg` células e as 65 x 65 amostras dela. */
function photoOf(
  world: number,
  seg: number,
  height: (x: number, z: number) => number,
  extra: Partial<World3dMapPhoto> = {},
): World3dMapPhoto {
  const heights: number[] = []
  for (let row = 0; row <= seg; row++)
    for (let col = 0; col <= seg; col++)
      heights.push(mm(height(-world / 2 + (world * col) / seg, -world / 2 + (world * row) / seg)))
  const field = { seg, heights }
  const samples: number[] = []
  for (let row = 0; row < 65; row++)
    for (let col = 0; col < 65; col++)
      samples.push(
        cm(
          world3dFieldHeight(
            field,
            world,
            -world / 2 + (world * col) / 64,
            -world / 2 + (world * row) / 64,
          ),
        ),
      )
  const limit = world / 2 - 1.5
  return {
    version: 1,
    worldSize: world,
    bounds: { minX: -limit, maxX: limit, minZ: -limit, maxZ: limit },
    terrain: { rows: 65, columns: 65, heights: samples, sizeX: world, sizeZ: world },
    colliders: [],
    waterLevel: null,
    scene: null,
    field,
    campfires: [],
    bridges: [],
    ...extra,
  }
}

const hills = (x: number, z: number) =>
  2 * Math.sin(x * 0.21) * Math.cos(z * 0.17) + 0.4 * Math.sin(x * 0.9 + z)

describe('o mapa de sempre continua com os mesmos bytes', () => {
  it('grade que divide 64: a placa única e o hash de antes do lote D', async () => {
    // Os valores fixos saíram do código da origin/staging (9d54113442) para a mesma foto.
    const photo: World3dMapPhoto = {
      version: 1,
      worldSize: 40,
      bounds: { minX: -18.5, maxX: 18.5, minZ: -18.5, maxZ: 18.5 },
      terrain: { rows: 2, columns: 2, heights: [0, 0, 0, 0], sizeX: 40, sizeZ: 40 },
      colliders: [{ x: 3, z: -2, r: 0.8, ground: 0 }],
      waterLevel: null,
      scene: null,
      field: { seg: 1, heights: [0, 0, 0, 0] },
      campfires: [],
      bridges: [],
    }
    const result = await compileWorld3dMap(photo, { firstEntityId: 10 })
    if (!result.ok) throw new Error(JSON.stringify(result.issues))
    expect(result.map.terrainHash).toBe(
      '1747f10c5aa242b7cda05a1a97fa72632fc14fafa41a8af8ffde331fbc0d6ae2',
    )
    expect(createHash('sha256').update(JSON.stringify(result.map)).digest('hex')).toBe(
      'bec3962ac2f7a7d70208d05458cb5c3059151763613b5232b3d8f00e1264af7d',
    )
    expect(result.water).toBeUndefined()
  })
})

describe('o chão em placas na grade do motor', () => {
  it('cada vértice do motor fica a menos de 6 mm do chão do kernel, e as placas cabem no kernel', async () => {
    const photo = photoOf(120, 100, hills)
    const field = photo.field as World3dTerrainField
    const tiles = world3dTerrainTiles(field)
    // As placas cobrem toda a grade, sem sobra nem buraco.
    const covered = new Set<string>()
    for (const tile of tiles) {
      expect(tile.w / tile.k).toBeLessThanOrEqual(64)
      expect(tile.h / tile.k).toBeLessThanOrEqual(64)
      expect(world3dTileError(field, tile)).toBeLessThanOrEqual(0.005)
      for (let x = tile.x0; x < tile.x0 + tile.w; x++)
        for (let z = tile.z0; z < tile.z0 + tile.h; z++) covered.add(`${x}:${z}`)
    }
    expect(covered.size).toBe(100 * 100)
    const result = await compileWorld3dMap(photo, { firstEntityId: 1 })
    if (!result.ok) throw new Error(JSON.stringify(result.issues))
    const plates = result.map.assets.filter((asset) => asset.kind === 'packed-heightfield')
    expect(plates).toHaveLength(tiles.length)
    for (const [index, plate] of plates.entries()) {
      if (plate.kind !== 'packed-heightfield') continue
      expect(decodePackedMillimetres(plate.millimetres, plate.rows * plate.columns)).toEqual(
        world3dTileHeights(field, tiles[index]!),
      )
    }
  })

  it('o chão plano vira placas de passo largo (poucas amostras)', async () => {
    const photo = photoOf(120, 100, () => 1.25)
    const tiles = world3dTerrainTiles(photo.field as World3dTerrainField)
    const samples = tiles.reduce((sum, t) => sum + (t.w / t.k + 1) * (t.h / t.k + 1), 0)
    // Quatro blocos de 50 x 50 células, cada um uma placa de 2 x 2 amostras.
    expect(samples).toBe(16)
  })

  it('sem a grade medida ou com a grade que não bate com a foto: recusa (falha fechada)', async () => {
    const { field: _field, ...withoutField } = photoOf(120, 100, hills)
    const missing = await compileWorld3dMap(withoutField, { firstEntityId: 1 })
    expect(missing.ok ? null : missing.issues[0]?.code).toBe('MAP_INVALID')
    const good = photoOf(120, 100, hills)
    const other = photoOf(120, 100, (x, z) => hills(x, z) + 0.02)
    const mixed = await compileWorld3dMap({ ...good, field: other.field }, { firstEntityId: 1 })
    expect(mixed.ok ? null : mixed.issues[0]?.code).toBe('MAP_INVALID')
  })

  it('o chão detalhado demais é recusado com o lugar e o que mudar', async () => {
    const photo = photoOf(400, 320, (x, z) => hills(x, z) + Math.sin(x * 1.7) * Math.cos(z * 1.3))
    const result = await compileWorld3dMap(photo, { firstEntityId: 1 })
    if (result.ok) throw new Error('deveria recusar')
    const found = result.issues.find((item) => item.code === 'MAP_TERRAIN_DETAIL_EXCEEDED')
    expect(found?.location).not.toBeNull()
    expect(found?.suggestion).toContain('mundo menor')
    expect(found?.suggestion).toContain(`perto de x ${found?.location?.x}`)
  })
})

describe('a água e o cenário do Molda', () => {
  it('água rasa (até 1,1 m): nenhuma regra nova; água funda: o resgate da regra individual', async () => {
    const { rules } = await compileGame3dAdvancedRules('cooperative', 'a'.repeat(64))
    const bowl = (x: number, z: number) => -Math.max(0, 3 - Math.hypot(x - 10, z - 10) / 3)
    const dry = await withWorld3dMap(rules, photoOf(120, 100, bowl))
    const shallow = await withWorld3dMap(rules, photoOf(120, 100, bowl, { waterLevel: -2 }))
    if (!dry.ok || !shallow.ok) throw new Error('recusado')
    // O chão desce até -3; com a água em -2, a fundura máxima é 1 m: ninguém é resgatado.
    expect(shallow.rules).toEqual(dry.rules)
    const deep = await withWorld3dMap(rules, photoOf(120, 100, bowl, { waterLevel: -1 }))
    if (!deep.ok) throw new Error(JSON.stringify(deep.issues))
    const action = deep.rules.actions.find((item) => item.id === WORLD_3D_WATER_ACTION)
    expect(action?.trigger).toBe('tick')
    // Sem fogueira: nenhum campo novo; o resgate vai para (1,5; chão; 1,5).
    expect(JSON.stringify(deep.rules.entities)).not.toContain(WORLD_3D_WATER_FIELD)
    expect(JSON.stringify(action)).toContain('"value":1.5')
  })

  it('com fogueiras: o campo da fogueira tocada nos corpos dos jogadores', async () => {
    const { rules } = await compileGame3dAdvancedRules('cooperative', 'a'.repeat(64))
    const bowl = (x: number, z: number) => -Math.max(0, 3 - Math.hypot(x - 10, z - 10) / 3)
    const result = await withWorld3dMap(
      rules,
      photoOf(120, 100, bowl, { waterLevel: -1, campfires: [{ x: -20, z: 5 }] }),
    )
    if (!result.ok) throw new Error(JSON.stringify(result.issues))
    const players = result.rules.entities.filter(
      (definition) => definition.owner === 'player' && definition.bodyKind === 'dynamic',
    )
    expect(players.length).toBeGreaterThan(0)
    for (const definition of players)
      expect(definition.fields.map((field) => field.id)).toContain(WORLD_3D_WATER_FIELD)
  })

  it('a ponte sobre a água entra como malha parada (MP-38); o Molda, recusado com o que trocar', async () => {
    const bowl = (x: number, z: number) => -Math.max(0, 3 - Math.hypot(x - 10, z - 10) / 3)
    const bridged = await compileWorld3dMap(
      photoOf(120, 100, bowl, {
        waterLevel: -1,
        bridges: [{ x1: 0, z1: 10, x2: 20, z2: 10, w: 4 }],
      }),
      { firstEntityId: 1 },
    )
    if (!bridged.ok) throw new Error(JSON.stringify(bridged.issues))
    const deck = bridged.map.assets.filter((asset) => asset.kind === 'packed-trimesh')
    expect(deck).toHaveLength(1)
    expect(bridged.map.entities.some((entity) => entity.id.startsWith('map-ponte-'))).toBe(true)
    expect(
      bridged.map.initialState.some((entity) => entity.definitionId.startsWith('map-ponte-')),
    ).toBe(true)
    const molda = await compileWorld3dMap(photoOf(120, 100, hills, { scene: 'molda' }), {
      firstEntityId: 1,
    })
    // MP-38: a foto com o cenário só vale com o cenário que o compilador leu do código.
    if (molda.ok) throw new Error('deveria recusar o cenário que o compilador não leu')
    expect(molda.issues[0]?.code).toBe('MAP_SCENE_UNSUPPORTED')
    expect(molda.issues[0]?.suggestion).toContain('bloco de cenário')
  })

  it('o nome reservado da água (agua-) nas regras da criança é recusado', async () => {
    const { rules } = await compileGame3dAdvancedRules('cooperative', 'a'.repeat(64))
    const tricky = {
      ...rules,
      actions: rules.actions.map((action, index) =>
        index === 0 ? { ...action, id: 'agua-minha' } : action,
      ),
    }
    const result = await withWorld3dMap(tricky, photoOf(120, 100, hills))
    expect(result.ok ? null : result.issues[0]?.code).toBe('MAP_INVALID')
  })
})

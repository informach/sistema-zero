/**
 * Precisão do chão do Mundo 3D no kernel qualificado (lote D do passo 3, MP-38).
 *
 * TOLERÂNCIA DECIDIDA ANTES DE MEDIR: 1 cm entre o chão do kernel e o chão em que o motor individual
 * anda (`groundHeight`, a grade visual), em todo ponto medido. É o "1 px" da `controller-parity` do
 * lote C trazido para os metros do Mundo 3D: 1 cm é menos que um pixel na câmera do jogo a 5 m.
 * Ela não é alargada depois da medida; o que não cabe nela é recusado na compilação do mapa.
 *
 * A sonda: uma esfera de 2 mm, dinâmica, solta 2 cm acima do chão do motor; no primeiro tick em que
 * ela para de cair, o chão do kernel ali é o centro dela menos o raio (num declive de até 60°, o
 * contato fora do centro soma no máximo 2 mm). A comparação é com o `groundHeight` do motor real,
 * no mesmo (x, z) em que a sonda parou, não com a grade que a compilação usou.
 */
import { describe, expect, test } from 'bun:test'
import { validateRules } from '@sistemazero/core/multiplayer'
import { createSimulation } from '@sistemazero/multiplayer-sim/session'
import { world3dPhotoMeasure } from '../../world-3d/multiplayerField'
import { type World3dMapPhoto, withWorld3dMap } from '../../world-3d/multiplayerMap'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { createKitWindow } from './__fixtures__/world3d/kitWindow'
import { WORLD_3D_SOLO_SOURCE } from './__fixtures__/world3d/project'

const TOLERANCE = 0.01
const PROBE_RADIUS = 0.002
const SEED = { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] }

type Probe = { x: number; z: number; y: number }

const physics = (gravityScale: number) => ({
  sensor: false,
  gravityScale,
  friction: 1,
  restitution: 0,
  linearDamping: 0,
  angularDamping: 0,
  moveSpeed: 0,
  jumpSpeed: 0,
  maxSpeed: 50,
})

/** As regras só com as sondas (o mapa entra pelo `withWorld3dMap`, ou pelos `extra`). */
function probeRules(
  probes: readonly Probe[],
  extra: { assets?: unknown[]; entities?: unknown[]; instances?: unknown[] } = {},
) {
  return {
    version: 1,
    abiVersion: 1,
    protocolVersion: 1,
    limitsVersion: 1,
    compilerVersion: '1.0.0',
    dimension: '3d',
    mode: 'cooperative',
    enabledModes: ['cooperative'],
    phases: [
      {
        id: 'medida',
        mode: 'cooperative',
        turnDurationTicks: null,
        joinPolicy: 'lobby-only',
        nextPhaseId: null,
        transition: { kind: 'literal', value: false },
      },
    ],
    initialPhaseId: 'medida',
    entities: [
      {
        id: 'sonda',
        owner: 'world',
        bodyKind: 'dynamic',
        controller: 'none',
        maxInstances: Math.max(1, probes.length),
        fields: [],
        physics: physics(1),
        colliders: [
          { id: 'bola', assetId: 'sonda-bola', position: [0, 0, 0], rotation: [0, 0, 0, 1] },
        ],
      },
      ...(extra.entities ?? []),
    ],
    globals: [],
    teams: [],
    objectives: [],
    actions: [],
    initialState: {
      entities: [
        ...probes.map((probe, index) => ({
          entityId: index + 1,
          generation: 1,
          definitionId: 'sonda',
          ownerSlot: null,
          position: [probe.x, probe.y, probe.z],
          rotation: [0, 0, 0, 1],
          fields: [],
          playerBinding: false,
        })),
        ...(extra.instances ?? []),
      ],
      globals: [],
    },
    assets: [{ kind: 'sphere', id: 'sonda-bola', radius: PROBE_RADIUS }, ...(extra.assets ?? [])],
  }
}

/** Roda até cada sonda pousar e devolve onde cada uma parou de cair (x, chão do kernel, z). */
async function landed(rules: unknown, count: number) {
  const kernel = await qualifiedKernel()
  const checked = validateRules(rules)
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const simulation = await createSimulation({
    rules: checked.value,
    kernelBytes: kernel.bytes,
    kernelHash: kernel.hash,
    seed: SEED,
    simulationId: 'a0000000-0000-4000-8000-0000000000d1',
    players: [1, 2, 3, 4],
    hostSlot: 1,
  })
  const found = new Map<number, [number, number, number]>()
  try {
    for (let tick = 1; tick <= 20 && found.size < count; tick++) {
      simulation.stepFrame({ version: 1, tick, hostSlot: 1, inputs: [], commands: [], events: [] })
      for (const entity of simulation.state.entities) {
        if (entity.definitionId !== 'sonda' || found.has(entity.entityId) || tick < 2) continue
        if (entity.velocity[1] > -0.05)
          found.set(entity.entityId, [
            entity.position[0],
            entity.position[1] - PROBE_RADIUS,
            entity.position[2],
          ])
      }
    }
  } finally {
    simulation.dispose()
  }
  return found
}

describe('a diagonal das células do heightfield (kernel qualificado)', () => {
  test('a mesma do motor: de (x0, z1) a (x1, z0), no heightfield e no empacotado', async () => {
    // Uma célula de 2 x 2 m com só o canto (x1, z1) erguido 1 m. Com a diagonal do motor, o
    // triângulo do canto (x0, z0) é plano (altura 0); com a outra, a sonda pousaria a 0,25 m.
    const probe = { x: -0.5, z: -0.5, y: 0.3 }
    for (const asset of [
      {
        kind: 'heightfield',
        id: 'celula',
        rows: 2,
        columns: 2,
        scale: [2, 1, 2],
        heights: [0, 0, 0, 1],
      },
      {
        kind: 'packed-heightfield',
        id: 'celula',
        rows: 2,
        columns: 2,
        scale: [2, 1, 2],
        millimetres: '0,0,0,1000',
      },
    ]) {
      const rules = probeRules([probe], {
        assets: [asset],
        entities: [
          {
            id: 'chao',
            owner: 'world',
            bodyKind: 'static',
            controller: 'none',
            maxInstances: 1,
            fields: [],
            physics: physics(0),
            colliders: [
              { id: 'campo', assetId: 'celula', position: [0, 0, 0], rotation: [0, 0, 0, 1] },
            ],
          },
        ],
        instances: [
          {
            entityId: 50,
            generation: 1,
            definitionId: 'chao',
            ownerSlot: null,
            position: [0, 0, 0],
            rotation: [0, 0, 0, 1],
            fields: [],
            playerBinding: false,
          },
        ],
      })
      const [found] = [...(await landed(rules, 1)).values()]
      if (!found) throw new Error(`A sonda não pousou (${asset.kind}).`)
      console.log(JSON.stringify({ diagonal: asset.kind, pouso: found }))
      expect(Math.abs(found[1])).toBeLessThan(0.001)
    }
  })
})

/** Abre o mundo no runtime real, tira a foto com a medida e devolve o motor para conferir. */
async function openWorld(source: string) {
  const window = createKitWindow({ source })
  const measure = world3dPhotoMeasure(window.api)
  await window.run()
  await window.loaded()
  const result = window.api.exportCollisionMap()
  if (!result.ok) throw new Error(`O mundo não foi fotografado: ${result.code}`)
  const photo = measure.finish(result.map) as World3dMapPhoto
  const api = window.api as unknown as { groundHeight(x: number, z: number): number }
  return { window, photo, groundHeight: (x: number, z: number) => api.groundHeight(x, z) }
}

/** O chão pela grade de 65 x 65 da foto (o que o kernel recebia antes do lote D). */
function legacyGround(photo: World3dMapPhoto, x: number, z: number) {
  const { terrain } = photo
  const n = terrain.columns - 1
  const gx = Math.min(n, Math.max(0, ((x + terrain.sizeX / 2) / terrain.sizeX) * n))
  const gz = Math.min(n, Math.max(0, ((z + terrain.sizeZ / 2) / terrain.sizeZ) * n))
  const ix = Math.min(n - 1, Math.floor(gx))
  const iz = Math.min(n - 1, Math.floor(gz))
  const u = gx - ix
  const v = gz - iz
  const h = (row: number, col: number) => terrain.heights[row * terrain.columns + col]!
  const a = h(iz, ix)
  const b = h(iz + 1, ix)
  const c = h(iz + 1, ix + 1)
  const d = h(iz, ix + 1)
  return u + v <= 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v)
}

/** Sondas numa grade, fora das árvores, pedras e paredes. */
function probesOver(
  photo: World3dMapPhoto,
  groundHeight: (x: number, z: number) => number,
  side: number,
) {
  const probes: Probe[] = []
  const { minX, maxX, minZ, maxZ } = photo.bounds
  for (let i = 0; i < side; i++)
    for (let j = 0; j < side; j++) {
      // Um pouco fora da grade do motor (+0,37 m) para cair dentro das células, não nos vértices.
      const x = minX + 2 + ((maxX - minX - 4) * (i + 0.5)) / side + 0.37
      const z = minZ + 2 + ((maxZ - minZ - 4) * (j + 0.5)) / side + 0.21
      if (photo.colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 0.6)) continue
      probes.push({ x, z, y: groundHeight(x, z) + 0.02 + PROBE_RADIUS })
    }
  return probes
}

async function measureWorld(name: string, source: string) {
  const { window, photo, groundHeight } = await openWorld(source)
  try {
    const probes = probesOver(photo, groundHeight, 10)
    const merged = await withWorld3dMap(probeRules(probes), photo)
    if (!merged.ok) throw new Error(JSON.stringify(merged.issues))
    const found = await landed(merged.rules, probes.length)
    let worst = 0
    let before = 0
    for (const [x, y, z] of found.values())
      worst = Math.max(worst, Math.abs(y - groundHeight(x, z)))
    for (const probe of probes)
      before = Math.max(
        before,
        Math.abs(legacyGround(photo, probe.x, probe.z) - groundHeight(probe.x, probe.z)),
      )
    const row = {
      mundo: name,
      grade: photo.field?.seg,
      placas: merged.map.assets.filter(
        (a) => a.kind === 'packed-heightfield' || a.kind === 'heightfield',
      ).length,
      sondas: found.size,
      maxDiferencaM: Number(worst.toFixed(5)),
      antesDoLoteDM: Number(before.toFixed(5)),
    }
    console.log(JSON.stringify(row))
    expect(found.size).toBe(probes.length)
    return row
  } finally {
    window.api.disposeAll()
  }
}

describe('o chão do kernel é o chão em que o motor anda (tolerância de 1 cm)', () => {
  test('o mundo da fixture (120 m, morros 3): placas na grade do motor', async () => {
    const row = await measureWorld('fixture-120', WORLD_3D_SOLO_SOURCE)
    expect(row.grade).not.toBe(64)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)

  test('um mundo de 160 m com os morros padrão', async () => {
    const row = await measureWorld(
      'padrao-160',
      `SZWorld3D.setup({ style: "floresta", world: 160 });\nSZWorld3D.person("#f97316", "bone");`,
    )
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)

  test('um mundo pequeno (grade de 64): a placa única de sempre, também dentro de 1 cm', async () => {
    const row = await measureWorld(
      'pequeno-40',
      `SZWorld3D.setup({ style: "floresta", world: 40 });\nSZWorld3D.terrain(2, 6);\nSZWorld3D.person("#f97316", "bone");`,
    )
    expect(row.grade).toBe(64)
    expect(row.placas).toBe(1)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)
})

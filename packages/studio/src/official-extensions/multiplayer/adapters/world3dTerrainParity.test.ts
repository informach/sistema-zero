/**
 * Precisão do chão do Mundo 3D no kernel qualificado (lote D do passo 3, MP-38).
 *
 * TOLERÂNCIA DECIDIDA ANTES DE MEDIR: 1 cm entre o chão do kernel e o chão em que o motor individual
 * anda (`groundHeight`, a grade visual), em todo ponto medido. É o "1 px" da `controller-parity` do
 * lote C trazido para os metros do Mundo 3D: 1 cm é menos que um pixel na câmera do jogo a 5 m.
 * Ela não é alargada depois da medida; o que não cabe nela é recusado na compilação do mapa.
 *
 * A sonda: uma esfera de 3 cm, dinâmica, solta 1 cm acima do chão do motor (uma esfera de
 * milímetros atravessa o chão: fica abaixo da folga de contato do Rapier). Do tick 4 ao 8 ela está
 * no chão (parada ou rolando no declive), e em cada tick o centro dela é comparado com a altura em
 * que uma esfera de 3 cm encosta nos TRIÂNGULOS DO MOTOR naquele (x, z): os vértices vêm do
 * `groundHeight` do motor real (a grade em que ele anda), e a conta é a distância de ponto a
 * triângulo, sem nada do mapa compilado. Chão do kernel igual ao do motor ⇒ as duas alturas batem.
 */
import { describe, expect, test } from 'bun:test'
import { type KernelSeed, validateRules } from '@sistemazero/core/multiplayer'
import { createSimulation } from '@sistemazero/multiplayer-sim/session'
import { world3dPhotoMeasure } from '../../world-3d/multiplayerField'
import { type World3dMapPhoto, withWorld3dMap } from '../../world-3d/multiplayerMap'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { createKitWindow } from './__fixtures__/world3d/kitWindow'
import { WORLD_3D_SOLO_SOURCE } from './__fixtures__/world3d/project'

const TOLERANCE = 0.01
const PROBE_RADIUS = 0.03
const SEED: KernelSeed = {
  public: [11, 22, 55, 66],
  private: [33, 44, 77, 88, 99, 111, 222, 333],
}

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

/**
 * Roda `ticks` passos e devolve, de cada sonda, onde ela estava (x, chão do kernel, z) em cada tick
 * a partir de `from`: a sonda cai 2 cm em menos de 3 ticks e depois fica no chão (rolando no
 * declive, sempre encostada); cada amostra é um ponto do chão do kernel.
 */
async function samples(rules: unknown, ticks: number, from: number) {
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
  const found = new Map<number, [number, number, number][]>()
  try {
    for (let tick = 1; tick <= ticks; tick++) {
      simulation.stepFrame({ version: 1, tick, hostSlot: 1, inputs: [], commands: [], events: [] })
      if (tick < from) continue
      for (const entity of simulation.state.entities) {
        if (entity.definitionId !== 'sonda') continue
        const list = found.get(entity.entityId) ?? []
        list.push([entity.position[0], entity.position[1], entity.position[2]])
        found.set(entity.entityId, list)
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
      // 0,3 m de queda: parada no chão bem antes do tick 15.
      const found = [...(await samples(rules, 15, 15)).values()][0]?.[0]
      if (!found) throw new Error(`A sonda não pousou (${asset.kind}).`)
      console.log(JSON.stringify({ diagonal: asset.kind, pouso: found }))
      // O centro fica um raio acima do chão plano (0), menos a folga de contato do Rapier.
      expect(Math.abs(found[1] - PROBE_RADIUS)).toBeLessThan(0.002)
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

type V3 = readonly [number, number, number]
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** Distância de um ponto a um triângulo (a região de Voronoi do ponto mais próximo). */
function pointTriangle(p: V3, a: V3, b: V3, c: V3): number {
  const ab = sub(b, a)
  const ac = sub(c, a)
  const ap = sub(p, a)
  const d1 = dot(ab, ap)
  const d2 = dot(ac, ap)
  let q: V3
  if (d1 <= 0 && d2 <= 0) q = a
  else {
    const bp = sub(p, b)
    const d3 = dot(ab, bp)
    const d4 = dot(ac, bp)
    const cp = sub(p, c)
    const d5 = dot(ab, cp)
    const d6 = dot(ac, cp)
    const vc = d1 * d4 - d3 * d2
    const vb = d5 * d2 - d1 * d6
    const va = d3 * d6 - d5 * d4
    const along = (o: V3, e: V3, s: number): V3 => [
      o[0] + e[0] * s,
      o[1] + e[1] * s,
      o[2] + e[2] * s,
    ]
    if (d3 >= 0 && d4 <= d3) q = b
    else if (vc <= 0 && d1 >= 0 && d3 <= 0) q = along(a, ab, d1 / (d1 - d3))
    else if (d6 >= 0 && d5 <= d6) q = c
    else if (vb <= 0 && d2 >= 0 && d6 <= 0) q = along(a, ac, d2 / (d2 - d6))
    else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0)
      q = along(b, sub(c, b), (d4 - d3) / (d4 - d3 + (d5 - d6)))
    else {
      const denom = 1 / (va + vb + vc)
      const v = vb * denom
      const w = vc * denom
      q = [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]
    }
  }
  const d = sub(p, q)
  return Math.sqrt(dot(d, d))
}

/**
 * A altura do centro de uma esfera de raio `r` que encosta, por cima, nos triângulos do motor em
 * (x, z): a maior entre as alturas em que ela toca cada triângulo por perto.
 */
function restingCenter(
  groundHeight: (x: number, z: number) => number,
  world: number,
  seg: number,
  x: number,
  z: number,
  r: number,
): number {
  const step = world / seg
  const vertex = (col: number, row: number): V3 => {
    const vx = -world / 2 + col * step
    const vz = -world / 2 + row * step
    return [vx, groundHeight(vx, vz), vz]
  }
  let best = Number.NEGATIVE_INFINITY
  const c0 = Math.max(0, Math.floor((x - r + world / 2) / step))
  const c1 = Math.min(seg - 1, Math.floor((x + r + world / 2) / step))
  const r0 = Math.max(0, Math.floor((z - r + world / 2) / step))
  const r1 = Math.min(seg - 1, Math.floor((z + r + world / 2) / step))
  for (let col = c0; col <= c1; col++)
    for (let row = r0; row <= r1; row++) {
      const a = vertex(col, row)
      const b = vertex(col, row + 1)
      const c = vertex(col + 1, row + 1)
      const d = vertex(col + 1, row)
      // Os dois triângulos do motor: (a, b, d) e (b, c, d), a diagonal de (x0, z1) a (x1, z0).
      for (const [p, q, s] of [
        [a, b, d],
        [b, c, d],
      ] as const) {
        // Acima de `hi` a esfera não encosta; descendo, o primeiro y que encosta e depois a bissecção.
        const top = Math.max(p[1], q[1], s[1]) + r + 0.01
        const bottom = Math.min(p[1], q[1], s[1]) - r - 0.01
        let hi = top
        let lo = Number.NaN
        for (let k = 1; k <= 64; k++) {
          const y = top - ((top - bottom) * k) / 64
          if (pointTriangle([x, y, z], p, q, s) <= r) {
            lo = y
            break
          }
          hi = y
        }
        if (Number.isNaN(lo)) continue
        for (let k = 0; k < 60; k++) {
          const mid = (lo + hi) / 2
          if (pointTriangle([x, mid, z], p, q, s) <= r) lo = mid
          else hi = mid
        }
        best = Math.max(best, lo)
      }
    }
  return best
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
      probes.push({ x, z, y: groundHeight(x, z) + 0.01 + PROBE_RADIUS })
    }
  return probes
}

async function measureWorld(name: string, source: string) {
  const { window, photo, groundHeight } = await openWorld(source)
  try {
    const probes = probesOver(photo, groundHeight, 12)
    // O kernel aceita até 64 corpos dinâmicos: as sondas vão em lotes de 48.
    let landedCount = 0
    let worst = 0
    let before = 0
    let plates = 0
    for (let start = 0; start < probes.length; start += 48) {
      const batch = probes.slice(start, start + 48)
      const merged = await withWorld3dMap(probeRules(batch), photo)
      if (!merged.ok) throw new Error(JSON.stringify(merged.issues))
      plates = merged.map.assets.filter(
        (a) => a.kind === 'packed-heightfield' || a.kind === 'heightfield',
      ).length
      const found = await samples(merged.rules, 8, 4)
      landedCount += found.size
      const seg = photo.field?.seg ?? 0
      for (const list of found.values())
        for (const [x, y, z] of list) {
          const expected = restingCenter(groundHeight, photo.worldSize, seg, x, z, PROBE_RADIUS)
          worst = Math.max(worst, Math.abs(y - expected))
        }
    }
    for (const probe of probes)
      before = Math.max(
        before,
        Math.abs(legacyGround(photo, probe.x, probe.z) - groundHeight(probe.x, probe.z)),
      )
    const row = {
      mundo: name,
      grade: photo.field?.seg,
      placas: plates,
      sondas: landedCount,
      maxDiferencaM: Number(worst.toFixed(5)),
      antesDoLoteDM: Number(before.toFixed(5)),
    }
    console.log(JSON.stringify(row))
    expect(landedCount).toBe(probes.length)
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

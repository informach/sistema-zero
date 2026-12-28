/**
 * O cenário do Molda no kernel qualificado (MP-36, 28/12/2026): o chão do kernel é o chão em que o
 * jogo individual anda.
 *
 * TOLERÂNCIA DECIDIDA ANTES DE MEDIR: 1 cm, a mesma do chão do Mundo 3D no lote D
 * (`world3dTerrainParity.test.ts`). Ela não é alargada depois da medida.
 *
 * O lado individual é a cena aberta como o Jogo 3D a abre (`carregarCena3DDoProjeto`, com a carga
 * por regiões dos motores do Estúdio): os triângulos do `MundoDoTeste` dela (`colisoes`), o mesmo
 * objeto do `apoio` e do `resolve` do jogo, e do relevo em campo. O lado do kernel são as regras com
 * o cenário (`withMoldaSceneCollision`), as malhas e as placas que a partida recebe. A sonda é uma
 * esfera de 3 cm solta 1 cm acima do chão individual; do tick 4 ao 8 o centro dela é comparado com a
 * altura em que a mesma esfera encosta, por cima, nos triângulos da cena individual naquele (x, z).
 */
import { describe, expect, test } from 'bun:test'
import { type KernelSeed, validateRules } from '@sistemazero/core/multiplayer'
import { createSimulation } from '@sistemazero/multiplayer-sim/session'
import { Box3, Vector3 } from 'three'
import { criarTransporteDeEnsaio } from '../../../testing/scene3dTransportFixture'
import { carregarCena3DDoProjeto } from '../../../three/scene3d'
import { withMoldaSceneCollision } from '../moldaScene'
import { readMoldaSceneCollision } from '../moldaSceneReader'
import { qualifiedKernel } from '../simulator/__tests__/kernel'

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

function probeRules(probes: readonly Probe[]) {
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
    ],
    globals: [],
    teams: [],
    objectives: [],
    actions: [],
    initialState: {
      entities: probes.map((probe, index) => ({
        entityId: index + 1,
        generation: 1,
        definitionId: 'sonda',
        ownerSlot: null,
        position: [probe.x, probe.y, probe.z],
        rotation: [0, 0, 0, 1],
        fields: [],
        playerBinding: false,
      })),
      globals: [],
    },
    assets: [{ kind: 'sphere', id: 'sonda-bola', radius: PROBE_RADIUS }],
  }
}

async function samples(rules: unknown, ticks: number, from: number) {
  const kernel = await qualifiedKernel()
  const checked = validateRules(rules)
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const simulation = await createSimulation({
    rules: checked.value,
    kernelBytes: kernel.bytes,
    kernelHash: kernel.hash,
    seed: SEED,
    simulationId: 'a0000000-0000-4000-8000-0000000000d6',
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

/** A altura do centro de uma esfera de raio `r` que encosta, por cima, nos triângulos dados. */
function restingCenter(triangles: Float64Array, x: number, z: number, r: number): number {
  let best = Number.NEGATIVE_INFINITY
  for (let t = 0; t < triangles.length; t += 9) {
    const p: V3 = [triangles[t]!, triangles[t + 1]!, triangles[t + 2]!]
    const q: V3 = [triangles[t + 3]!, triangles[t + 4]!, triangles[t + 5]!]
    const s: V3 = [triangles[t + 6]!, triangles[t + 7]!, triangles[t + 8]!]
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
  return best
}

/** Abre a cena como o Jogo 3D a abre e mede a colisão do kernel contra ela. */
async function measureScene(name: string, options: Parameters<typeof criarTransporteDeEnsaio>[0]) {
  const fonte = await criarTransporteDeEnsaio(options)
  const signal = new AbortController().signal
  const solo = await carregarCena3DDoProjeto(fonte.assetId, fonte.assets, signal, { carga: 'tudo' })
  try {
    const read = await readMoldaSceneCollision(fonte.assets, fonte.assetId, signal)
    if (!read.ok) throw new Error(read.issue.message)
    // Uma grade de sondas sobre o cenário (fora dos vértices: +0,37 m e +0,21 m).
    const origem = options?.origem ?? { x: -32, z: -32 }
    const span = (options?.colunas ?? 64) * (options?.passo ?? 1)
    // Até 64 corpos dinâmicos no kernel: 7 × 7 sondas.
    const side = 7
    const probes: Probe[] = []
    for (let i = 0; i < side; i++)
      for (let j = 0; j < side; j++) {
        const x = origem.x + 3 + ((span - 6) * (i + 0.5)) / side + 0.37
        const z = origem.z + 3 + ((span - 6) * (j + 0.5)) / side + 0.21
        const ground = solo.colisoes.apoio(x, z, 0, 200, -200, 0.35)
        if (!ground) continue
        probes.push({ x, z, y: ground.y + 0.01 + PROBE_RADIUS })
      }
    const checked = validateRules(probeRules(probes))
    if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
    const merged = await withMoldaSceneCollision(checked.value, read.collision, read.name)
    if (!merged.ok) throw new Error(merged.issue.message)
    const found = await samples(merged.rules, 8, 4)
    let worst = 0
    for (const list of found.values())
      for (const [x, y, z] of list) {
        const near = solo.colisoes.triangulosNaCaixa(
          new Box3(new Vector3(x - 0.5, -1e4, z - 0.5), new Vector3(x + 0.5, 1e4, z + 0.5)),
        )
        worst = Math.max(worst, Math.abs(y - restingCenter(near, x, z, PROBE_RADIUS)))
      }
    const row = {
      cena: name,
      malhas: merged.scene.meshes,
      placas: merged.scene.plates,
      triangulos: merged.scene.triangles,
      sondas: found.size,
      maxDiferencaM: Number(worst.toFixed(5)),
    }
    console.log(JSON.stringify(row))
    expect(found.size).toBe(probes.length)
    expect(probes.length).toBeGreaterThan(30)
    return row
  } finally {
    solo.descartar()
  }
}

describe('o chão do kernel é o chão do cenário do Molda no jogo individual (1 cm)', () => {
  test('cenário com colinas no terreno de sempre (malha) e uma rampa', async () => {
    const row = await measureScene('colinas-malha', { comRelevo: true, comRampa: true })
    expect(row.malhas).toBeGreaterThan(0)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)

  test('relevo em campo (mundos grandes): placas de heightfield', async () => {
    const row = await measureScene('colinas-campo', { comRelevo: true, relevoEmCampo: true })
    expect(row.placas).toBeGreaterThan(0)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)

  test('relevo em campo com buraco: a placa do buraco vai como malha, sem chão no buraco', async () => {
    const row = await measureScene('campo-com-buraco', {
      comRelevo: true,
      relevoEmCampo: true,
      comBuraco: true,
    })
    expect(row.malhas).toBeGreaterThan(0)
    expect(row.maxDiferencaM).toBeLessThanOrEqual(TOLERANCE)
  }, 120_000)
})

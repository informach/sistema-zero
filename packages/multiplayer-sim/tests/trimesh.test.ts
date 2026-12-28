/**
 * A malha de triângulos parada no kernel (MP-36/38, 28/12/2026): o chão e as paredes do cenário do
 * Molda e o tabuleiro da ponte do Mundo 3D. Aqui ficam a régua (Core e kernel juntos), o chão que a
 * malha segura e o custo dela no checkpoint, que é o que o `trimeshGeometryTriangleBytes` cobra. A
 * paridade com o jogo individual é a do Estúdio (`moldaSceneParity.test.ts` e
 * `world3dBridgeParity.test.ts`).
 */
import { expect, test } from 'bun:test'
import {
  encodePackedTrimesh,
  estimateRuleCost,
  MULTIPLAYER_LIMITS_V1 as limits,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { createSimulation, type SimulationSession } from '../src/session'
import { load2dFixture } from './fixtures/replay-2d'

type Json = Record<string, unknown>

const PROBE_RADIUS = 0.1

const physics = (extra: Json = {}) => ({
  sensor: false,
  gravityScale: 1,
  friction: 0.8,
  restitution: 0,
  linearDamping: 0,
  angularDamping: 0,
  moveSpeed: 0,
  jumpSpeed: 0,
  maxSpeed: 20,
  ...extra,
})

/** Duas faces de um retângulo horizontal na altura `y`. */
function quad(x0: number, z0: number, x1: number, z1: number, y: number): number[] {
  return [x0, y, z0, x0, y, z1, x1, y, z0, x1, y, z0, x0, y, z1, x1, y, z1]
}

/** Um retângulo vertical (a frente de um degrau) de `y0` a `y1`, em x = `x`. */
function riser(x: number, z0: number, z1: number, y0: number, y1: number): number[] {
  return [x, y0, z0, x, y1, z0, x, y0, z1, x, y0, z1, x, y1, z0, x, y1, z1]
}

/** A escada: três pisos horizontais em x de −6 a 6, com as frentes verticais. */
const TREADS = [
  { x0: -6, x1: -2, y: 0 },
  { x0: -2, x1: 2, y: 0.5 },
  { x0: 2, x1: 6, y: 1.25 },
] as const
function staircase(): number[] {
  const triangles: number[] = []
  for (const tread of TREADS) triangles.push(...quad(tread.x0, -3, tread.x1, 3, tread.y))
  triangles.push(...riser(-2, -3, 3, 0, 0.5), ...riser(2, -3, 3, 0.5, 1.25))
  return triangles
}

/** Uma grade de `side × side` células de 1 m, com morros suaves. */
function grid(side: number): number[] {
  const height = (x: number, z: number) => 0.4 * Math.sin(x / 5) + 0.3 * Math.cos(z / 7)
  const triangles: number[] = []
  const origin = -side / 2
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      const x0 = origin + i,
        z0 = origin + j,
        x1 = x0 + 1,
        z1 = z0 + 1
      const a = [x0, height(x0, z0), z0],
        b = [x1, height(x1, z0), z0],
        c = [x0, height(x0, z1), z1],
        d = [x1, height(x1, z1), z1]
      triangles.push(...a, ...c, ...b, ...b, ...c, ...d)
    }
  return triangles
}

function meshRules(
  triangles: number[],
  probes: readonly (readonly [number, number, number])[],
  patch: { mesh?: Json; asset?: Json } = {},
): Json {
  const packed = encodePackedTrimesh(triangles)
  if (!packed) throw new Error('Malha vazia.')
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
        id: 'jogo',
        mode: 'cooperative',
        turnDurationTicks: null,
        joinPolicy: 'lobby-only',
        nextPhaseId: null,
        transition: { kind: 'literal', value: false },
      },
    ],
    initialPhaseId: 'jogo',
    entities: [
      {
        id: 'sonda',
        owner: 'world',
        bodyKind: 'dynamic',
        controller: 'none',
        maxInstances: Math.max(1, probes.length),
        fields: [],
        physics: physics(),
        colliders: [{ id: 'c', assetId: 'bola', position: [0, 0, 0], rotation: [0, 0, 0, 1] }],
      },
      {
        id: 'cenario',
        owner: 'world',
        bodyKind: 'static',
        controller: 'none',
        maxInstances: 1,
        fields: [],
        physics: physics({ gravityScale: 0 }),
        colliders: [{ id: 'c', assetId: 'malha', position: [0, 0, 0], rotation: [0, 0, 0, 1] }],
        ...patch.mesh,
      },
    ],
    globals: [],
    teams: [],
    objectives: [],
    actions: [],
    initialState: {
      entities: [
        {
          entityId: 100,
          generation: 1,
          definitionId: 'cenario',
          ownerSlot: null,
          position: [0, 0, 0],
          rotation: [0, 0, 0, 1],
          fields: [],
          playerBinding: false,
        },
        ...probes.map((position, index) => ({
          entityId: index + 1,
          generation: 1,
          definitionId: 'sonda',
          ownerSlot: null,
          position: [...position],
          rotation: [0, 0, 0, 1],
          fields: [],
          playerBinding: false,
        })),
      ],
      globals: [],
    },
    assets: [
      { kind: 'sphere', id: 'bola', radius: PROBE_RADIUS },
      { kind: 'packed-trimesh', id: 'malha', ...packed, ...patch.asset },
    ],
  }
}

function idle(session: SimulationSession, ticks: number) {
  for (let i = 0; i < ticks; i++) session.step([], [])
}

test('a malha parada segura as sondas na altura de cada piso, ao centímetro', async () => {
  const probes = TREADS.map((tread) => [(tread.x0 + tread.x1) / 2, tread.y + 1, 0] as const)
  const session = await createSimulation({
    ...(await load2dFixture()),
    rules: meshRules(staircase(), probes),
  })
  try {
    idle(session, 60)
    TREADS.forEach((tread, index) => {
      const probe = session.state.entities.find((e) => e.entityId === index + 1)
      if (!probe) throw new Error('Sonda ausente.')
      expect(Math.abs(probe.position[1] - (tread.y + PROBE_RADIUS))).toBeLessThan(0.01)
      expect(Math.abs(probe.position[0] - probes[index]![0])).toBeLessThan(0.01)
    })
  } finally {
    session.dispose()
  }
})

test('a parede da malha empurra para fora quem nasce encostado nela', async () => {
  // A sonda nasce no piso de baixo com 5 cm dentro da frente do segundo degrau (x = −2).
  const rules = meshRules(staircase(), [[-2.05, PROBE_RADIUS + 0.01, 0]])
  const session = await createSimulation({ ...(await load2dFixture()), rules })
  try {
    idle(session, 30)
    const probe = session.state.entities.find((e) => e.entityId === 1)!
    expect(probe.position[0]).toBeLessThan(-2 - PROBE_RADIUS + 0.01)
    expect(probe.position[0]).toBeGreaterThan(-2.5)
    expect(Math.abs(probe.position[1] - PROBE_RADIUS)).toBeLessThan(0.01)
  } finally {
    session.dispose()
  }
})

test('o checkpoint da malha grande cabe no custo cobrado e volta igual', async () => {
  // A maior grade quadrada que cabe num asset: 64 × 64 células = 8.192 triângulos.
  const triangles = grid(64)
  const probes = [
    [0, 2, 0],
    [10.5, 2, -7.25],
    [-20, 2, 15],
  ] as const
  const rules = meshRules(triangles, probes)
  const checked = validateRules(rules)
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const asset = checked.value.assets.find((a) => a.id === 'malha')
  if (asset?.kind !== 'packed-trimesh') throw new Error('Asset ausente.')
  expect(asset.triangleCount).toBe(8192)
  expect(asset.vertexCount).toBe(65 * 65)
  const charged =
    limits.trimeshGeometryBaseBytes +
    asset.vertexCount * limits.trimeshGeometryVertexBytes +
    asset.triangleCount * limits.trimeshGeometryTriangleBytes
  expect(estimateRuleCost(checked.value).collisionGeometryBytes).toBe(
    charged + probes.length * limits.primitiveGeometryByteBudget,
  )
  expect(charged).toBeLessThanOrEqual(limits.maxCollisionGeometryBytes)

  const config = await load2dFixture()
  // A mesma partida com uma malha de dois triângulos: a diferença dos checkpoints é a malha.
  const small = await createSimulation({
    ...config,
    rules: meshRules(quad(-40, -40, 40, 40, -1), probes),
  })
  const a = await createSimulation({ ...config, rules })
  let b = await createSimulation({ ...config, rules })
  try {
    for (let tick = 1; tick <= 90; tick++) {
      expect(a.step([], [])).toEqual(b.step([], []))
      small.step([], [])
      if (tick === 45) {
        const bytes = a.checkpoint()
        expect(bytes.byteLength).toBeLessThanOrEqual(limits.maxCheckpointBytes)
        const meshBytes = bytes.byteLength - small.checkpoint().byteLength
        console.info(
          `malha de ${asset.triangleCount} triângulos: ${meshBytes} bytes no checkpoint (${(meshBytes / asset.triangleCount).toFixed(1)} por triângulo); cobrado ${charged}`,
        )
        expect(meshBytes).toBeLessThanOrEqual(charged)
        b.dispose()
        b = await createSimulation({ ...config, rules })
        b.restore(bytes)
        expect(b.checkpoint()).toEqual(bytes)
      }
    }
    // As sondas pousaram nos morros (nenhuma atravessou a malha).
    for (const [index, start] of probes.entries()) {
      const probe = a.state.entities.find((e) => e.entityId === index + 1)!
      const height = 0.4 * Math.sin(probe.position[0] / 5) + 0.3 * Math.cos(probe.position[2] / 7)
      expect(probe.position[1]).toBeGreaterThan(height)
      expect(probe.position[1]).toBeLessThan(height + PROBE_RADIUS * 1.2 + 0.01)
      expect(Math.hypot(probe.position[0] - start[0], probe.position[2] - start[2])).toBeLessThan(5)
    }
    expect(a.checkpoint()).toEqual(b.checkpoint())
  } finally {
    small.dispose()
    a.dispose()
    b.dispose()
  }
}, 120_000)

test('a malha sem vértice repetido (triângulos soltos) também cabe no custo cobrado', async () => {
  // O pior caso dos vértices: cada triângulo com três vértices só dele (2.730 × 3 = 8.190).
  const triangles: number[] = []
  for (let i = 0; i < 2730; i++) {
    const x = (i % 60) * 1.5 - 45,
      z = Math.floor(i / 60) * 1.5 - 35
    triangles.push(x, 0, z, x, 0.05, z + 1, x + 1, 0.1, z)
  }
  const probes = [[0.3, 1, 0.3]] as const
  const rules = meshRules(triangles, probes)
  const checked = validateRules(rules)
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const asset = checked.value.assets.find((a) => a.id === 'malha')
  if (asset?.kind !== 'packed-trimesh') throw new Error('Asset ausente.')
  expect(asset.vertexCount).toBe(8190)
  const charged =
    limits.trimeshGeometryBaseBytes +
    asset.vertexCount * limits.trimeshGeometryVertexBytes +
    asset.triangleCount * limits.trimeshGeometryTriangleBytes
  const config = await load2dFixture()
  const small = await createSimulation({
    ...config,
    rules: meshRules(quad(-40, -40, 40, 40, -1), probes),
  })
  const game = await createSimulation({ ...config, rules })
  try {
    for (let tick = 1; tick <= 30; tick++) {
      game.step([], [])
      small.step([], [])
    }
    const meshBytes = game.checkpoint().byteLength - small.checkpoint().byteLength
    console.info(
      `triângulos soltos: ${asset.triangleCount} triângulos e ${asset.vertexCount} vértices, ${meshBytes} bytes no checkpoint; cobrado ${charged}`,
    )
    expect(meshBytes).toBeLessThanOrEqual(charged)
  } finally {
    small.dispose()
    game.dispose()
  }
})

test('a régua da malha: só parada, sem sensor nem controle, e o texto do kernel (Core e kernel)', async () => {
  const config = await load2dFixture()
  const cases: [string, { mesh?: Json; asset?: Json }][] = [
    ['malha num corpo que cai', { mesh: { bodyKind: 'dynamic' } }],
    ['malha num corpo que anda', { mesh: { bodyKind: 'kinematic' } }],
    ['malha sensora', { mesh: { physics: physics({ gravityScale: 0, sensor: true }) } }],
    ['índice fora da malha', { asset: { indices: '0,1,2,2,1,99' } }],
    ['índice repetido no triângulo', { asset: { indices: '0,1,2,2,2,3' } }],
    ['contagem errada', { asset: { triangleCount: 3 } }],
  ]
  for (const [name, patch] of cases) {
    const rules = meshRules(quad(-1, -1, 1, 1, 0), [[0, 1, 0]], patch)
    expect(validateRules(rules).ok, name).toBe(false)
    await expect(createSimulation({ ...config, rules }), name).rejects.toBeDefined()
  }
  const accepted = await createSimulation({
    ...config,
    rules: meshRules(quad(-1, -1, 1, 1, 0), [[0, 1, 0]]),
  })
  accepted.dispose()
})

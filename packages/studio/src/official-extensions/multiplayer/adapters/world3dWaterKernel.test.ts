/**
 * A água do Mundo 3D no kernel qualificado (lote D do passo 3, MP-38): a regra do jogo individual
 * a pé. Pés mais de 1,1 m abaixo da água → o corpo volta 1,5 m adiante (em x e z) da última
 * fogueira tocada (a menos de 5 m), ou do centro do mundo sem fogueira, na altura do chão do motor.
 * Água rasa não faz nada (nem empurra, nem freia: o arrasto é do carro, que na partida não anda).
 */
import { describe, expect, test } from 'bun:test'
import { type KernelSeed, validateRules } from '@sistemazero/core/multiplayer'
import { createSimulation } from '@sistemazero/multiplayer-sim/session'
import { type World3dMapPhoto, withWorld3dMap } from '../../world-3d/multiplayerMap'
import { world3dFieldHeight } from '../../world-3d/multiplayerTerrain'
import { qualifiedKernel } from '../simulator/__tests__/kernel'

const SEED: KernelSeed = {
  public: [11, 22, 55, 66],
  private: [33, 44, 77, 88, 99, 111, 222, 333],
}
const WORLD = 120
const SEG = 100
const HALF = 0.9 // cápsula de 1,8 m: os pés ficam 0,9 m abaixo do centro
const mm = (value: number) => Math.round(value * 1000) / 1000
const cm = (value: number) => Math.round(value * 100) / 100
/** Um lago redondo em (10, 10), com fundo a -3 m; o resto do chão em 0. */
const lake = (x: number, z: number) => -Math.max(0, 3 - Math.hypot(x - 10, z - 10) / 3)

function photo(extra: Partial<World3dMapPhoto>): World3dMapPhoto {
  const heights: number[] = []
  for (let row = 0; row <= SEG; row++)
    for (let col = 0; col <= SEG; col++)
      heights.push(mm(lake(-WORLD / 2 + (WORLD * col) / SEG, -WORLD / 2 + (WORLD * row) / SEG)))
  const field = { seg: SEG, heights }
  const samples: number[] = []
  for (let row = 0; row < 65; row++)
    for (let col = 0; col < 65; col++)
      samples.push(
        cm(
          world3dFieldHeight(
            field,
            WORLD,
            -WORLD / 2 + (WORLD * col) / 64,
            -WORLD / 2 + (WORLD * row) / 64,
          ),
        ),
      )
  return {
    version: 1,
    worldSize: WORLD,
    bounds: { minX: -58.5, maxX: 58.5, minZ: -58.5, maxZ: 58.5 },
    terrain: { rows: 65, columns: 65, heights: samples, sizeX: WORLD, sizeZ: WORLD },
    colliders: [],
    waterLevel: -0.5,
    scene: null,
    field,
    campfires: [],
    bridges: [],
    ...extra,
  }
}

const ground = (x: number, z: number) =>
  world3dFieldHeight(photo({}).field as { seg: number; heights: number[] }, WORLD, x, z)

/** Dois corpos de jogador: o 1 começa na fogueira (seco), o 2 dentro do lago fundo. */
function rules() {
  const lit = (value: unknown) => ({ kind: 'literal', value })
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
        transition: lit(false),
      },
    ],
    initialPhaseId: 'jogo',
    entities: [
      {
        id: 'avatar',
        owner: 'player',
        bodyKind: 'dynamic',
        controller: 'platformer',
        maxInstances: 4,
        fields: [],
        physics: {
          sensor: false,
          gravityScale: 1,
          friction: 0.8,
          restitution: 0,
          linearDamping: 0,
          angularDamping: 0,
          moveSpeed: 4,
          jumpSpeed: 7,
          maxSpeed: 20,
        },
        colliders: [
          { id: 'corpo', assetId: 'capsula', position: [0, 0, 0], rotation: [0, 0, 0, 1] },
        ],
      },
    ],
    globals: [],
    teams: [],
    objectives: [],
    actions: [
      {
        // O jogador 1 pula no lago (o teste o leva ao fundo de uma vez).
        id: 'mergulhar',
        trigger: 'input',
        allowedRoles: ['player'],
        phaseIds: [],
        arguments: [],
        condition: lit(true),
        effects: [
          {
            kind: 'transform',
            target: { kind: 'actor', definitionId: 'avatar' },
            position: [lit(10), lit(mm(ground(10, 10) + HALF + 0.01)), lit(10)],
          },
        ],
      },
    ],
    initialState: {
      entities: [
        [1, -20, 5],
        [2, 10, 10],
      ].map(([slot, x, z]) => ({
        entityId: slot!,
        generation: 1,
        definitionId: 'avatar',
        ownerSlot: slot!,
        position: [x!, mm(ground(x!, z!) + HALF + 0.01), z!],
        rotation: [0, 0, 0, 1],
        fields: [],
        playerBinding: true,
      })),
      globals: [],
    },
    assets: [{ kind: 'capsule', id: 'capsula', halfHeight: 0.5, radius: 0.4 }],
  }
}

async function run(map: World3dMapPhoto, ticks: number, dive: number | null) {
  const merged = await withWorld3dMap(rules(), map)
  if (!merged.ok) throw new Error(JSON.stringify(merged.issues))
  const checked = validateRules(merged.rules)
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const kernel = await qualifiedKernel()
  const simulation = await createSimulation({
    rules: checked.value,
    kernelBytes: kernel.bytes,
    kernelHash: kernel.hash,
    seed: SEED,
    simulationId: 'a0000000-0000-4000-8000-0000000000d2',
    players: [1, 2, 3, 4],
    hostSlot: 1,
  })
  try {
    for (let tick = 1; tick <= ticks; tick++) {
      const step = simulation.stepFrame({
        version: 1,
        tick,
        hostSlot: 1,
        events: [],
        commands: [],
        inputs:
          tick === dive
            ? [{ playerSlot: 1, seatEpoch: 1, seq: 1, tick, action: 'mergulhar', values: [] }]
            : [],
      })
      void step
    }
    const at = (id: number) => simulation.state.entities.find((entity) => entity.entityId === id)!
    const result = { one: at(1).position, two: at(2).position }
    console.log(JSON.stringify({ agua: map.waterLevel, fogueiras: map.campfires, ...result }))
    return result
  } finally {
    simulation.dispose()
  }
}

describe('água do Mundo 3D no kernel (regra do jogo individual a pé)', () => {
  test('sem fogueira: quem fica fundo volta para (1,5; chão; 1,5)', async () => {
    const { two, one } = await run(photo({}), 20, null)
    // O corpo 2 nasceu no fundo (pés a 2,5 m abaixo da água): resgatado e em pé no ponto.
    expect(Math.abs(two[0] - 1.5)).toBeLessThan(0.05)
    expect(Math.abs(two[2] - 1.5)).toBeLessThan(0.05)
    expect(Math.abs(two[1] - HALF - ground(two[0], two[2]))).toBeLessThan(0.05)
    // O corpo 1, no seco, não se mexe.
    expect(Math.abs(one[0] + 20)).toBeLessThan(0.05)
    expect(Math.abs(one[2] - 5)).toBeLessThan(0.05)
  })

  test('com fogueira tocada: o resgate volta 1,5 m adiante da fogueira', async () => {
    const { one } = await run(photo({ campfires: [{ x: -20, z: 5 }] }), 30, 10)
    expect(Math.abs(one[0] - -18.5)).toBeLessThan(0.05)
    expect(Math.abs(one[2] - 6.5)).toBeLessThan(0.05)
    expect(Math.abs(one[1] - HALF - ground(-18.5, 6.5))).toBeLessThan(0.05)
  })

  test('água rasa: nenhum resgate (o lago com o nível em -2 tem só 1 m de fundura)', async () => {
    const { two } = await run(photo({ waterLevel: -2 }), 20, null)
    expect(Math.abs(two[0] - 10)).toBeLessThan(0.3)
    expect(Math.abs(two[2] - 10)).toBeLessThan(0.3)
  })
})

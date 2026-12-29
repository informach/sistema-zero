/**
 * A água e a queda do cenário do Molda no Mundo 3D, no kernel qualificado (MP-38, 29/12/2026): a
 * regra do `importedSafety` do jogo individual (`world-3d/runtimeScene.ts`).
 *
 * - pés mais de 1,2 m abaixo do nível da água do ponto (o mar em todo lugar, o lago dentro do
 *   contorno e fora das ilhas, o rio nos triângulos da lâmina, com o nível de cada vértice), ou
 *   100 m abaixo do chão mais baixo do cenário: o corpo volta para a última fogueira tocada ou,
 *   sem ela, para o último lugar seco em que estava apoiado;
 * - água rasa (pés abaixo do nível, mas menos de 1,2 m) molha e não resgata; quem está molhado não
 *   muda o lugar seguro;
 * - na ilha do lago não há água.
 *
 * O chão do mapa é o do cenário (`withWorld3dMap` com o cenário lido): aqui, uma laje plana em
 * y = 0 de 120 × 120 m, em dois triângulos.
 */
import { describe, expect, test } from 'bun:test'
import { type KernelSeed, validateRules } from '@sistemazero/core/multiplayer'
import { type AguaDeCenario, prepararConsultaDaAgua } from '@sistemazero/molda-cenarios-core/v2'
import { createSimulation } from '@sistemazero/multiplayer-sim/session'
import {
  type World3dMapPhoto,
  type World3dMapScene,
  withWorld3dMap,
} from '../../world-3d/multiplayerMap'
import { qualifiedKernel } from '../simulator/__tests__/kernel'

const SEED: KernelSeed = {
  public: [11, 22, 55, 66],
  private: [33, 44, 77, 88, 99, 111, 222, 333],
}
const HALF = 0.9 // cápsula de 1,8 m: os pés ficam 0,9 m abaixo do centro
const lit = (value: unknown) => ({ kind: 'literal', value })

/** A foto do mundo com o cenário aberto: sem grade, com o chão do motor no centro e nas fogueiras. */
function photo(extra: Partial<World3dMapPhoto> = {}): World3dMapPhoto {
  return {
    version: 1,
    worldSize: 120,
    bounds: { minX: -58.5, maxX: 58.5, minZ: -58.5, maxZ: 58.5 },
    terrain: {
      rows: 65,
      columns: 65,
      heights: new Array(65 * 65).fill(0),
      sizeX: 120,
      sizeZ: 120,
    },
    colliders: [],
    waterLevel: null,
    scene: 'molda',
    campfires: [],
    bridges: [],
    scenes: ['cena-do-lago'],
    originGround: 0,
    ...extra,
  }
}

const square = (cx: number, cz: number, half: number) => [
  { x: cx - half, z: cz - half },
  { x: cx + half, z: cz - half },
  { x: cx + half, z: cz + half },
  { x: cx - half, z: cz + half },
]

/** Um lago como o Molda grava (o contorno no espaço do lago, girado e escalado). */
function lago(
  id: string,
  nivel: number,
  centro: { x: number; z: number },
  meio: number,
  ilhas?: { x: number; z: number }[][],
) {
  return {
    id,
    nome: id,
    tipo: 'lago',
    modelo: null,
    centro,
    giro: 0,
    escala: 1,
    nivel,
    profundidade: 3,
    contorno: square(0, 0, meio),
    recorte: square(0, 0, meio),
    ...(ilhas ? { ilhas } : {}),
  }
}

/** A laje do cenário e as águas dele, como o leitor as entrega (com a lâmina de cada rio). */
function scene(aguas: unknown[]): World3dMapScene {
  const laminas = (aguas as AguaDeCenario[]).flatMap((agua) => {
    if (agua.tipo !== 'rio') return []
    const superficie = prepararConsultaDaAgua(agua).superficie
    return superficie
      ? [
          {
            id: agua.id,
            posicoes: Array.from(superficie.posicoes),
            indices: Array.from(superficie.indices),
          },
        ]
      : []
  })
  const s = 60
  return {
    id: 'cena-do-lago',
    name: 'Cena do lago',
    collision: {
      triangulos: new Float64Array([-s, 0, -s, -s, 0, s, s, 0, -s, s, 0, -s, -s, 0, s, s, 0, s]),
      campo: null,
      limiteInferior: 0,
      aguas,
      laminas,
    },
  }
}

/** Quatro corpos de jogador nos pontos dados (centro na altura do chão + meia cápsula). */
function rules(
  starts: readonly (readonly [number, number])[],
  dive: readonly [number, number, number],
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
        // O jogador 1 vai de uma vez ao ponto dado (o lago, o rio ou o fundo do mundo).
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
            position: dive.map(lit),
          },
        ],
      },
    ],
    initialState: {
      entities: starts.map(([x, z], index) => ({
        entityId: index + 1,
        generation: 1,
        definitionId: 'avatar',
        ownerSlot: index + 1,
        position: [x, HALF + 0.01, z],
        rotation: [0, 0, 0, 1],
        fields: [],
        playerBinding: true,
      })),
      globals: [],
    },
    assets: [{ kind: 'capsule', id: 'capsula', halfHeight: 0.5, radius: 0.4 }],
  }
}

type V3 = readonly [number, number, number]

async function run(options: {
  readonly photo: World3dMapPhoto
  readonly scene: World3dMapScene
  readonly starts: readonly (readonly [number, number])[]
  readonly dive?: { readonly tick: number; readonly to: V3 }
  readonly ticks: number
}): Promise<{ positions: V3[]; fields: Record<string, number>[] }> {
  const merged = await withWorld3dMap(
    rules(options.starts, options.dive?.to ?? [0, 0, 0]),
    options.photo,
    options.scene,
  )
  if (!merged.ok) throw new Error(JSON.stringify(merged.issues))
  const checked = validateRules(merged.rules)
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const kernel = await qualifiedKernel()
  const simulation = await createSimulation({
    rules: checked.value,
    kernelBytes: kernel.bytes,
    kernelHash: kernel.hash,
    seed: SEED,
    simulationId: 'a0000000-0000-4000-8000-0000000000e8',
    players: [1, 2, 3, 4],
    hostSlot: 1,
  })
  try {
    for (let tick = 1; tick <= options.ticks; tick++)
      simulation.stepFrame({
        version: 1,
        tick,
        hostSlot: 1,
        events: [],
        commands: [],
        inputs:
          tick === options.dive?.tick
            ? [{ playerSlot: 1, seatEpoch: 1, seq: 1, tick, action: 'mergulhar', values: [] }]
            : [],
      })
    const avatars = options.starts.map(
      (_, index) => simulation.state.entities.find((entity) => entity.entityId === index + 1)!,
    )
    const positions = avatars.map((entity) => [...entity.position] as unknown as V3)
    const fields = avatars.map((entity) =>
      Object.fromEntries(entity.fields.map((item) => [item.fieldId, Number(item.value)] as const)),
    )
    console.log(JSON.stringify({ positions, fields }))
    return { positions, fields }
  } finally {
    simulation.dispose()
  }
}

const near = (a: number, b: number, slack = 0.05) => Math.abs(a - b) <= slack

describe('a água e a queda do cenário do Molda no Mundo 3D, no kernel (MP-38)', () => {
  // O lago fundo (nível 2 m sobre a laje em 0) com uma ilha no meio, e um lago raso (nível 1 m).
  const aguas = [
    lago('fundo', 2, { x: 20, z: 20 }, 8, [square(0, 0, 2)]),
    lago('raso', 1, { x: -20, z: 20 }, 6),
  ]

  test('fundo resgata para o lugar seguro; a ilha é seca; o raso só molha', async () => {
    const { positions, fields } = await run({
      photo: photo(),
      scene: scene(aguas),
      // 1 no seco; 2 dentro do lago fundo; 3 na ilha; 4 no lago raso.
      starts: [
        [-30, -30],
        [24, 24],
        [20, 20],
        [-20, 20],
      ],
      ticks: 20,
    })
    const [one, two, three, four] = positions as [V3, V3, V3, V3]
    // 1: seco e apoiado, não se mexe e guarda o próprio lugar como seguro.
    expect(near(one[0], -30) && near(one[2], -30)).toBe(true)
    expect(near(fields[0]!['agua-seguro-x']!, -30) && near(fields[0]!['agua-seguro-z']!, -30)).toBe(
      true,
    )
    // 2: nasceu no fundo (pés 2 m abaixo da água) sem nunca ter estado no seco: volta ao centro.
    expect(near(two[0], 0) && near(two[2], 0)).toBe(true)
    expect(near(two[1], HALF, 0.06)).toBe(true)
    // 3: na ilha, seco.
    expect(near(three[0], 20) && near(three[2], 20)).toBe(true)
    expect(fields[2]!['agua-molhada']).toBe(0)
    // 4: no raso (1 m), molhado e sem resgate; o lugar seguro não muda (o centro).
    expect(near(four[0], -20) && near(four[2], 20)).toBe(true)
    expect(fields[3]!['agua-molhada']).toBe(1)
    expect(near(fields[3]!['agua-seguro-x']!, 0) && near(fields[3]!['agua-seguro-z']!, 0)).toBe(
      true,
    )
  }, 60_000)

  test('quem mergulha no fundo volta para o último lugar seco em que estava apoiado', async () => {
    const { positions } = await run({
      photo: photo(),
      scene: scene(aguas),
      starts: [
        [-30, -30],
        [-40, -40],
        [-45, -45],
        [-50, -50],
      ],
      dive: { tick: 12, to: [16, HALF + 0.01, 16] },
      ticks: 24,
    })
    const one = positions[0]!
    expect(near(one[0], -30) && near(one[2], -30)).toBe(true)
  }, 60_000)

  test('com fogueira tocada, o resgate vai à fogueira, com os pés no chão do motor ali', async () => {
    const { positions } = await run({
      photo: photo({ campfires: [{ x: -28, z: -30, ground: 0 }] }),
      scene: scene(aguas),
      starts: [
        [-30, -30],
        [-40, -40],
        [-45, -45],
        [-50, -50],
      ],
      dive: { tick: 12, to: [16, HALF + 0.01, 16] },
      ticks: 24,
    })
    const one = positions[0]!
    expect(near(one[0], -28) && near(one[2], -30)).toBe(true)
    expect(near(one[1], HALF, 0.06)).toBe(true)
  }, 60_000)

  test('quem cai 100 m abaixo do chão mais baixo do cenário volta ao lugar seguro', async () => {
    const { positions } = await run({
      photo: photo(),
      scene: scene([]),
      starts: [
        [-30, -30],
        [-40, -40],
        [-45, -45],
        [-50, -50],
      ],
      dive: { tick: 12, to: [70, -101, 70] },
      ticks: 16,
    })
    const one = positions[0]!
    expect(near(one[0], -30) && near(one[2], -30)).toBe(true)
  }, 60_000)

  test('o rio: o nível de cada ponto é o da lâmina (fundo no alto do rio, raso perto do fim)', async () => {
    // A lâmina desce de 3 m a 1 m em 20 m (x de -40 a -20), com 6 m de largura.
    const rio = {
      id: 'rio',
      nome: 'rio',
      tipo: 'rio',
      pontos: [
        { x: -40, y: 3, z: -10 },
        { x: -20, y: 1, z: -10 },
      ],
      largura: 6,
      profundidade: 2,
      correnteza: 0,
    }
    const { positions, fields } = await run({
      photo: photo(),
      scene: scene([rio]),
      // 1 no seco; 2 no alto do rio (nível ~2,6 m); 3 perto do fim (nível ~1,1 m).
      starts: [
        [-30, -30],
        [-36, -10],
        [-21, -10],
        [-50, -50],
      ],
      ticks: 20,
    })
    expect(near(positions[1]![0], 0) && near(positions[1]![2], 0)).toBe(true)
    expect(near(positions[2]![0], -21) && near(positions[2]![2], -10)).toBe(true)
    expect(fields[2]!['agua-molhada']).toBe(1)
  }, 60_000)
})

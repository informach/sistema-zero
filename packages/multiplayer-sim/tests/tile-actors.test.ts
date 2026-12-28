/**
 * Os inimigos da campanha no kernel (MP-35, parte 2, 28/12/2026; `native/src/tiles2d.rs` e
 * `world2d.rs`): o terrestre cai até apoiar e vira na beirada e na parede; a pisada quica o herói no
 * passo e tira o inimigo do mundo; de lado, o herói pequeno volta ao ponto de retorno parado, o
 * forte vira pequeno e pisca, o invencível derrota; o com espinhos machuca na pisada; o casco
 * recolhe na pisada; o voador e o guardião seguem o seno do relógio da fase; e a régua dos
 * inimigos no Core e no kernel. A paridade tick a tick com a campanha real é a
 * `controller-parity-inimigos` do Estúdio.
 */
import { expect, test } from 'bun:test'
import { validateRules } from '@sistemazero/core/multiplayer'
import { createSimulation, type SimulationSession as Simulation } from '../src/session'
import { load2dFixture } from './fixtures/replay-2d'

const HALF = [12 / 16 / 2, 15 / 16 / 2] as const
const ENEMY_HALF = 7 / 16
const GRAVITY = 520 / 16
const DT = 1 / 60
/** O herói em pé no chão (topo do chão em y = 1). */
const STAND = 1 + HALF[1]
const ON_FLOOR = 1 + ENEMY_HALF

const physics = (overrides: Record<string, unknown> = {}) => ({
  sensor: false,
  gravityScale: 0,
  friction: 0,
  restitution: 0,
  linearDamping: 0,
  angularDamping: 0,
  moveSpeed: 0,
  jumpSpeed: 0,
  maxSpeed: 1,
  ...overrides,
})
const collider = (assetId: string) => [
  { id: 'corpo', assetId, position: [0, 0, 0], rotation: [0, 0, 0, 1] },
]
const numberField = (id: string, minimum: number, maximum: number, initialValue = 0) => ({
  id,
  scope: 'public',
  valueType: { kind: 'number', minimum, maximum },
  initialValue,
})
const ACTOR_FIELDS: Record<string, unknown[]> = {
  'tile-walker': [
    numberField('velocidade', 0, 1000),
    numberField('direcao', -1, 1, -1),
    { id: 'no-chao', scope: 'public', valueType: { kind: 'boolean' }, initialValue: false },
  ],
  'tile-spiky': [
    numberField('velocidade', 0, 1000),
    numberField('direcao', -1, 1, -1),
    { id: 'no-chao', scope: 'public', valueType: { kind: 'boolean' }, initialValue: false },
  ],
  'tile-shell': [
    numberField('velocidade', 0, 1000),
    numberField('direcao', -1, 1, -1),
    { id: 'no-chao', scope: 'public', valueType: { kind: 'boolean' }, initialValue: false },
    numberField('casco', 1, 3, 1),
    numberField('graca', 0, 1),
  ],
  'tile-flyer': [
    numberField('velocidade', 0, 1000),
    numberField('alcance', 0, 1000),
    numberField('origem-x', -100000, 100000),
    numberField('origem-y', -100000, 100000),
  ],
  'tile-boss': [
    numberField('velocidade', 0, 1000),
    numberField('alcance', 0, 1000),
    numberField('origem-x', -100000, 100000),
    numberField('origem-y', -100000, 100000),
    numberField('vida', 0, 1000),
    numberField('vida-inicial', 0, 1000),
  ],
}
const actor = (controller: keyof typeof ACTOR_FIELDS, boss = false) => ({
  id: controller,
  owner: 'world',
  bodyKind: 'kinematic',
  controller,
  maxInstances: 4,
  fields: ACTOR_FIELDS[controller],
  physics: physics({ sensor: true }),
  colliders: collider(boss ? 'chefe-forma' : 'inimigo-forma'),
})
const box = (entityId: number, definitionId: string, position: [number, number]) => ({
  entityId,
  generation: 1,
  definitionId,
  ownerSlot: null,
  position: [position[0], position[1], 0],
  rotation: [0, 0, 0, 1],
  fields: [],
  playerBinding: false,
})
type Fields = Record<string, number | boolean>
const placed = (
  entityId: number,
  definitionId: string,
  position: [number, number],
  fields: Fields,
) => ({
  ...box(entityId, definitionId, position),
  fields: Object.entries(fields).map(([fieldId, value]) => ({ fieldId, value })),
})

/**
 * O chão (x de 0 a 40, topo em y = 1), as paredes das pontas (x de 0 a 1 e de 39 a 40, até y = 4)
 * e um patamar solto (x de 10 a 16, topo em y = 5). O herói da vaga 1 nasce em `hero` com o ponto
 * de retorno em `back` e a forma `form`; os inimigos entram com `enemies`.
 */
function actorRules(
  hero: [number, number],
  enemies: ReturnType<typeof placed>[],
  { back = [30, STAND] as [number, number], form = 0, shield = 0 } = {},
) {
  return {
    version: 1,
    abiVersion: 1,
    protocolVersion: 1,
    limitsVersion: 1,
    compilerVersion: '1.0.0',
    dimension: '2d',
    mode: 'cooperative',
    enabledModes: ['cooperative'],
    phases: [
      {
        id: 'play',
        mode: 'cooperative',
        turnDurationTicks: null,
        joinPolicy: 'lobby-only',
        nextPhaseId: null,
        transition: { kind: 'literal', value: false },
      },
    ],
    initialPhaseId: 'play',
    entities: [
      {
        id: 'heroi',
        owner: 'player',
        bodyKind: 'kinematic',
        controller: 'tile-platformer',
        maxInstances: 4,
        fields: [
          numberField('retorno-x', -100000, 100000),
          numberField('retorno-y', -100000, 100000),
          numberField('forma', 0, 2),
          numberField('protegido-ate', -100000, 100000),
        ],
        physics: physics({
          gravityScale: GRAVITY / 9.81,
          moveSpeed: 82 / 16,
          jumpSpeed: 205 / 16,
          maxSpeed: 900 / 16,
        }),
        colliders: collider('heroi-forma'),
      },
      {
        id: 'chao',
        owner: 'world',
        bodyKind: 'static',
        controller: 'none',
        maxInstances: 1,
        fields: [],
        physics: physics(),
        colliders: collider('chao-forma'),
      },
      {
        id: 'parede',
        owner: 'world',
        bodyKind: 'static',
        controller: 'none',
        maxInstances: 2,
        fields: [],
        physics: physics(),
        colliders: collider('parede-forma'),
      },
      {
        id: 'patamar',
        owner: 'world',
        bodyKind: 'static',
        controller: 'none',
        maxInstances: 1,
        fields: [],
        physics: physics(),
        colliders: collider('patamar-forma'),
      },
      actor('tile-walker'),
      actor('tile-spiky'),
      actor('tile-shell'),
      actor('tile-flyer'),
      actor('tile-boss', true),
    ],
    globals: [],
    teams: [],
    objectives: [],
    actions: [],
    initialState: {
      entities: [
        {
          entityId: 1,
          generation: 1,
          definitionId: 'heroi',
          ownerSlot: 1,
          position: [hero[0], hero[1], 0],
          rotation: [0, 0, 0, 1],
          fields: [
            { fieldId: 'retorno-x', value: back[0] },
            { fieldId: 'retorno-y', value: back[1] },
            { fieldId: 'forma', value: form },
            { fieldId: 'protegido-ate', value: shield },
          ],
          playerBinding: true,
        },
        box(10, 'chao', [20, 0.5]),
        box(11, 'parede', [0.5, 2.5]),
        box(12, 'parede', [39.5, 2.5]),
        box(13, 'patamar', [13, 4.5]),
        ...enemies,
      ],
      globals: [],
    },
    assets: [
      { kind: 'box', id: 'heroi-forma', halfExtents: [HALF[0], HALF[1], 0] },
      { kind: 'box', id: 'chao-forma', halfExtents: [20, 0.5, 0] },
      { kind: 'box', id: 'parede-forma', halfExtents: [0.5, 1.5, 0] },
      { kind: 'box', id: 'patamar-forma', halfExtents: [3, 0.5, 0] },
      { kind: 'box', id: 'inimigo-forma', halfExtents: [ENEMY_HALF, ENEMY_HALF, 0] },
      { kind: 'box', id: 'chefe-forma', halfExtents: [12 / 16, 11 / 16, 0] },
    ],
  }
}
const walker = (entityId: number, at: [number, number], direction = -1, speed = 30 / 16) =>
  placed(entityId, 'tile-walker', at, { velocidade: speed, direcao: direction, 'no-chao': false })

async function open(rules: unknown) {
  const config = await load2dFixture()
  return createSimulation({ ...config, rules: rules as never })
}
function step(game: Simulation) {
  return game.stepFrame({
    version: 1,
    tick: game.state.tick + 1,
    hostSlot: 1,
    inputs: [],
    commands: [],
    events: [],
  })
}
const entity = (game: Simulation, id: number) =>
  game.state.entities.find((e) => e.entityId === id && e.generation === 1)
const field = (e: { fields: readonly { fieldId: string; value: unknown }[] }, id: string) =>
  e.fields.find((f) => f.fieldId === id)?.value
const hero = (game: Simulation) => game.state.entities.find((e) => e.ownerSlot === 1)!

test('o terrestre cai até apoiar no patamar, anda e vira na beirada; e vira na parede', async () => {
  const game = await open(
    actorRules([25, STAND], [walker(20, [11, 7], 1), walker(21, [3, ON_FLOOR], -1, 45 / 16)]),
  )
  try {
    let turnedAtEdge = false
    let turnedAtWall = false
    let rightmost = 0
    let leftmost = 100
    for (let tick = 0; tick < 240; tick++) {
      step(game)
      const ledge = entity(game, 20)!
      const floor = entity(game, 21)!
      rightmost = Math.max(rightmost, ledge.position[0] + ENEMY_HALF)
      leftmost = Math.min(leftmost, floor.position[0] - ENEMY_HALF)
      if (field(ledge, 'direcao') === -1) turnedAtEdge = true
      if (field(floor, 'direcao') === 1) turnedAtWall = true
    }
    const ledge = entity(game, 20)!
    // Apoiado no topo do patamar (y = 5), "no chão".
    expect(ledge.position[1]).toBe(5 + ENEMY_HALF)
    expect(field(ledge, 'no-chao')).toBe(true)
    // Vira quando a sonda de 1 px à frente não tem chão: nunca passa mais de um passo da beirada.
    expect(turnedAtEdge).toBe(true)
    expect(rightmost).toBeLessThan(16 + 1 / 16 + (30 / 16) * DT)
    // Na parede (x = 1): a sonda de 1 px à frente bate nela.
    expect(turnedAtWall).toBe(true)
    expect(leftmost).toBeGreaterThan(1 - (45 / 16) * DT)
  } finally {
    game.dispose()
  }
})

test('a pisada quica o herói no passo e tira o terrestre do mundo', async () => {
  // O herói cai de pouco acima do terrestre, que vem na direção dele.
  const game = await open(actorRules([10.8, 3], [walker(20, [11, ON_FLOOR], -1)]))
  try {
    let stompedAt = -1
    for (let tick = 0; tick < 40 && stompedAt < 0; tick++) {
      step(game)
      if (!entity(game, 20)) stompedAt = tick
    }
    expect(stompedAt).toBeGreaterThan(0)
    // No tick da pisada o herói já sobe (o quique de 180 px/s, cortado a 85 px/s sem o pulo).
    expect(hero(game).velocity[1]).toBeGreaterThan(0)
    const y = hero(game).position[1]
    step(game)
    expect(hero(game).position[1]).toBeGreaterThan(y)
  } finally {
    game.dispose()
  }
})

test('de lado: o pequeno volta ao ponto de retorno parado; o forte vira pequeno e pisca; o invencível derrota', async () => {
  const run = async (form: number) => {
    const game = await open(
      actorRules([8, STAND], [walker(20, [10, ON_FLOOR], -1)], { back: [30, STAND], form }),
    )
    try {
      const epoch = hero(game).transformEpoch
      for (let tick = 0; tick < 60; tick++) {
        step(game)
        if (form === 0 && hero(game).position[0] > 20) break
        if (form === 1 && field(hero(game), 'forma') === 0) break
        if (form === 2 && !entity(game, 20)) break
      }
      return { game, epoch }
    } catch (error) {
      game.dispose()
      throw error
    }
  }
  const small = await run(0)
  try {
    expect(hero(small.game).position[0]).toBe(30)
    expect(hero(small.game).velocity[0]).toBe(0)
    // Voltar ao ponto de retorno é um teletransporte (a tela não arrasta o herói até lá).
    expect(hero(small.game).transformEpoch).toBeGreaterThan(small.epoch)
    expect(entity(small.game, 20)).toBeDefined()
  } finally {
    small.game.dispose()
  }
  const strong = await run(1)
  try {
    expect(field(hero(strong.game), 'forma')).toBe(0)
    expect(field(hero(strong.game), 'protegido-ate')).toBe(strong.game.state.tick + 45)
    expect(hero(strong.game).position[0]).toBeLessThan(9)
  } finally {
    strong.game.dispose()
  }
  const star = await run(2)
  try {
    expect(entity(star.game, 20)).toBeUndefined()
    expect(field(hero(star.game), 'forma')).toBe(2)
    expect(hero(star.game).position[0]).toBeLessThan(9)
  } finally {
    star.game.dispose()
  }
})

test('o com espinhos machuca até na pisada; o casco pisado recolhe e conta a graça do chute', async () => {
  const spiky = await open(
    actorRules(
      [10.8, 3],
      [
        placed(20, 'tile-spiky', [11, ON_FLOOR], {
          velocidade: 30 / 16,
          direcao: -1,
          'no-chao': false,
        }),
      ],
    ),
  )
  try {
    for (let tick = 0; tick < 40 && hero(spiky).position[0] !== 30; tick++) step(spiky)
    expect(hero(spiky).position[0]).toBe(30)
    expect(entity(spiky, 20)).toBeDefined()
  } finally {
    spiky.dispose()
  }
  const shell = await open(
    actorRules(
      [10.8, 3],
      [
        placed(20, 'tile-shell', [11, ON_FLOOR], {
          velocidade: 30 / 16,
          direcao: -1,
          'no-chao': false,
          casco: 1,
          graca: 0,
        }),
      ],
    ),
  )
  try {
    for (let tick = 0; tick < 40 && field(entity(shell, 20)!, 'casco') === 1; tick++) step(shell)
    const retracted = entity(shell, 20)!
    expect(field(retracted, 'casco')).toBe(2)
    expect(field(retracted, 'graca') as number).toBeGreaterThan(0.35 - 2 * DT - 1e-12)
    expect(field(retracted, 'graca') as number).toBeLessThanOrEqual(0.35)
    const x = retracted.position[0]
    step(shell)
    // Recolhido, não anda.
    expect(entity(shell, 20)!.position[0]).toBe(x)
  } finally {
    shell.dispose()
  }
})

test('o voador e o guardião seguem o seno do relógio da fase', async () => {
  const game = await open(
    actorRules(
      [30, STAND],
      [
        placed(20, 'tile-flyer', [8, 4], {
          velocidade: 2,
          alcance: 3,
          'origem-x': 8,
          'origem-y': 4,
        }),
        placed(21, 'tile-boss', [20, 6], {
          velocidade: 1,
          alcance: 30 / 16,
          'origem-x': 20,
          'origem-y': 6,
          vida: 6,
          'vida-inicial': 6,
        }),
      ],
    ),
  )
  try {
    for (let tick = 1; tick <= 50; tick++) {
      step(game)
      // A fase começou no tick 0: no fim do tick n, o relógio andou 2n passos de 1/60 s.
      const clock = 2 * tick * DT
      const flyer = entity(game, 20)!
      expect(flyer.position[0]).toBeCloseTo(8 + Math.sin(clock * 2) * 3, 12)
      expect(flyer.position[1]).toBeCloseTo(4 - Math.sin(clock * 3) * 0.5, 12)
      const boss = entity(game, 21)!
      expect(boss.position[0]).toBeCloseTo(20 + Math.sin(clock) * (30 / 16), 12)
      expect(boss.position[1]).toBeCloseTo(6 + Math.abs(Math.sin(clock * 1.5)), 12)
    }
  } finally {
    game.dispose()
  }
})

test('o Core e o kernel recusam o inimigo sem os campos, que não é sensor ou com controle, e o herói sem ponto de retorno', async () => {
  const config = await load2dFixture()
  const base = () => actorRules([30, STAND], [walker(20, [11, ON_FLOOR])])
  type Rules = ReturnType<typeof base>
  const definition = (rules: Rules, id: string) =>
    (rules.entities as { id: string; fields: unknown[]; physics: { sensor: boolean } }[]).find(
      (d) => d.id === id,
    )!
  const cases: [string, (rules: Rules) => void][] = [
    [
      'sem a direção',
      (rules) => {
        definition(rules, 'tile-walker').fields = ACTOR_FIELDS['tile-walker']!.filter(
          (f) => (f as { id: string }).id !== 'direcao',
        )
        ;(rules.initialState.entities.at(-1) as { fields: { fieldId: string }[] }).fields = (
          rules.initialState.entities.at(-1) as { fields: { fieldId: string }[] }
        ).fields.filter((f) => f.fieldId !== 'direcao')
      },
    ],
    [
      'não sensor',
      (rules) => {
        definition(rules, 'tile-walker').physics = physics() as never
      },
    ],
    [
      'herói sem ponto de retorno',
      (rules) => {
        definition(rules, 'heroi').fields = [
          numberField('forma', 0, 2),
          numberField('protegido-ate', -100000, 100000),
        ]
        ;(rules.initialState.entities[0] as { fields: unknown[] }).fields = []
      },
    ],
    [
      'controle num inimigo',
      (rules) => {
        ;(rules.actions as unknown[]).push({
          id: 'empurrar',
          trigger: 'tick',
          allowedRoles: [],
          phaseIds: [],
          arguments: [],
          condition: { kind: 'literal', value: true },
          effects: [
            {
              kind: 'control',
              target: { kind: 'fixed', entityId: 20, generation: 1 },
              axes: [
                { kind: 'literal', value: 1 },
                { kind: 'literal', value: 0 },
                { kind: 'literal', value: 0 },
              ],
              jump: { kind: 'literal', value: false },
            },
          ],
        })
      },
    ],
  ]
  for (const [name, patch] of cases) {
    const rules = base()
    patch(rules)
    expect(validateRules(rules).ok, name).toBe(false)
    if (name === 'controle num inimigo') {
      // O kernel recusa o efeito na hora: a regra não se aplica e o inimigo segue andando sozinho.
      const game = await createSimulation({ ...config, rules: rules as never })
      try {
        const x = entity(game, 20)!.position[0]
        step(game)
        expect(entity(game, 20)!.position[0]).toBeLessThan(x)
      } finally {
        game.dispose()
      }
    } else
      await expect(
        createSimulation({ ...config, rules: rules as never }),
        name,
      ).rejects.toBeDefined()
  }
  expect(validateRules(base()).ok).toBe(true)
})

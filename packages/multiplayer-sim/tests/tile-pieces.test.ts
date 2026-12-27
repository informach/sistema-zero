/**
 * As peças da campanha no corpo de peças (MP-35, 27/12/2026): o buffer e o corte do pulo, correr,
 * a água, a escada, a plataforma de passar por baixo, a cabeçada numa caixa sólida e a zona simples
 * (os espinhos), no kernel (`native/src/tiles2d.rs` e `world2d.rs`). A paridade tick a tick com a
 * campanha real é a `controller-parity` do Estúdio; aqui ficam a regra no kernel, os contatos das
 * peças e a validação no Core e no kernel.
 */
import { expect, test } from 'bun:test'
import { validateRules } from '@sistemazero/core/multiplayer'
import { createSimulation, type SimulationSession as Simulation } from '../src/session'
import { load2dFixture } from './fixtures/replay-2d'

const HALF = [12 / 16 / 2, 15 / 16 / 2] as const
const GRAVITY = 520 / 16
const MOVE = 82 / 16
const RUN = 118 / 16
const JUMP = 205 / 16
const FALL = 900 / 16
const CUT = 85 / 16
const SWIM = 62 / 16
const WATER_JUMP = 120 / 16
/** O pé do herói em pé no chão (y = 1) ou afundado menos de 1 px. */
const STAND = 1 + HALF[1]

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
const zone = (id: string, controller: string) => ({
  id,
  owner: 'world',
  bodyKind: 'static',
  controller,
  maxInstances: 1,
  fields: [],
  physics: physics({ sensor: true }),
  colliders: collider(`${id}-forma`),
})
const placed = (entityId: number, definitionId: string, position: [number, number]) => ({
  entityId,
  generation: 1,
  definitionId,
  ownerSlot: null,
  position: [position[0], position[1], 0],
  rotation: [0, 0, 0, 1],
  fields: [],
  playerBinding: false,
})
const counter = (id: string) => ({
  id,
  scope: 'public',
  valueType: { kind: 'number', minimum: 0, maximum: 100000 },
  initialValue: 0,
})
const add = (id: string) => ({
  kind: 'set-global',
  fieldId: id,
  value: {
    kind: 'binary',
    op: 'add',
    left: { kind: 'global', fieldId: id },
    right: { kind: 'literal', value: 1 },
  },
})
const touching = (b: number) => ({
  kind: 'touching',
  a: { kind: 'fixed', entityId: 1, generation: 1 },
  b: { kind: 'fixed', entityId: b, generation: 1 },
})

/**
 * O chão (y de 0 a 1, x de 0 a 40) e, em cima dele: água (x 5 a 9, y 1 a 4), escada (x 12 a 13,
 * y 1 a 6), plataforma de passar por baixo (x 16 a 19, topo em y = 3), um bloco sólido (x 22 a 23,
 * y 3 a 4) e espinhos (x 26 a 27, y 1 a 2). O herói nasce em `x` com o pé no chão. As regras contam
 * os ticks em que o herói encosta no bloco (`cabecadas`) e nos espinhos (`espinhos`).
 */
function pieceRules(x: number, patch: (rules: Record<string, unknown>) => void = () => {}) {
  const rules: Record<string, unknown> = {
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
        fields: [],
        physics: physics({
          gravityScale: GRAVITY / 9.81,
          moveSpeed: MOVE,
          jumpSpeed: JUMP,
          maxSpeed: FALL,
        }),
        colliders: collider('heroi-forma'),
      },
      {
        id: 'chao',
        owner: 'world',
        bodyKind: 'static',
        controller: 'none',
        maxInstances: 2,
        fields: [],
        physics: physics(),
        colliders: collider('chao-forma'),
      },
      zone('agua', 'tile-water'),
      zone('escada', 'tile-ladder'),
      zone('fina', 'tile-one-way'),
      zone('espinho', 'tile-zone'),
    ],
    globals: [counter('cabecadas'), counter('espinhos')],
    teams: [],
    objectives: [],
    actions: [
      {
        id: 'andar',
        trigger: 'input',
        allowedRoles: ['player'],
        phaseIds: [],
        arguments: [
          { id: 'x', valueType: { kind: 'number', minimum: -1, maximum: 1 } },
          { id: 'y', valueType: { kind: 'number', minimum: -1, maximum: 1 } },
          { id: 'correr', valueType: { kind: 'number', minimum: 0, maximum: 1 } },
          { id: 'segurando', valueType: { kind: 'boolean' } },
          { id: 'pulo', valueType: { kind: 'boolean' } },
        ],
        condition: { kind: 'literal', value: true },
        effects: [
          {
            kind: 'control',
            target: { kind: 'actor', definitionId: 'heroi' },
            axes: [
              { kind: 'argument', argumentId: 'x' },
              { kind: 'argument', argumentId: 'y' },
              { kind: 'argument', argumentId: 'correr' },
            ],
            jump: {
              kind: 'binary',
              op: 'or',
              left: { kind: 'argument', argumentId: 'pulo' },
              right: { kind: 'argument', argumentId: 'segurando' },
            },
          },
        ],
      },
      {
        id: 'contatos',
        trigger: 'tick',
        allowedRoles: [],
        phaseIds: [],
        arguments: [],
        condition: { kind: 'literal', value: true },
        effects: [
          { kind: 'if', condition: touching(11), onTrue: [add('cabecadas')], onFalse: [] },
          { kind: 'if', condition: touching(24), onTrue: [add('espinhos')], onFalse: [] },
        ],
      },
    ],
    initialState: {
      entities: [
        {
          entityId: 1,
          generation: 1,
          definitionId: 'heroi',
          ownerSlot: 1,
          position: [x + HALF[0], STAND + 1 / 16, 0],
          rotation: [0, 0, 0, 1],
          fields: [],
          playerBinding: true,
        },
        placed(10, 'chao', [20, 0.5]),
        // O bloco é chão também: uma caixa sólida parada, com a cabeçada como contato.
        placed(11, 'chao', [22.5, 3.5]),
        placed(21, 'agua', [7, 2.5]),
        placed(22, 'escada', [12.5, 3.5]),
        placed(23, 'fina', [17.5, 2.5]),
        placed(24, 'espinho', [26.5, 1.5]),
      ],
      globals: [],
    },
    assets: [
      { kind: 'box', id: 'heroi-forma', halfExtents: [HALF[0], HALF[1], 0] },
      { kind: 'box', id: 'chao-forma', halfExtents: [20, 0.5, 0] },
      { kind: 'box', id: 'agua-forma', halfExtents: [2, 1.5, 0] },
      { kind: 'box', id: 'escada-forma', halfExtents: [0.5, 2.5, 0] },
      { kind: 'box', id: 'fina-forma', halfExtents: [2, 0.5, 0] },
      { kind: 'box', id: 'espinho-forma', halfExtents: [1, 0.5, 0] },
    ],
  }
  // O bloco tem a forma de uma célula (o chão usa a dele).
  ;(rules.assets as unknown[]).push({ kind: 'box', id: 'bloco-forma', halfExtents: [0.5, 0.5, 0] })
  ;(rules.entities as unknown[]).push({
    id: 'bloco',
    owner: 'world',
    bodyKind: 'static',
    controller: 'none',
    maxInstances: 1,
    fields: [],
    physics: physics(),
    colliders: collider('bloco-forma'),
  })
  const entities = (
    rules.initialState as { entities: { entityId: number; definitionId: string }[] }
  ).entities
  entities.find((e) => e.entityId === 11)!.definitionId = 'bloco'
  patch(rules)
  return rules
}

async function open(x: number) {
  const config = await load2dFixture()
  return createSimulation({ ...config, rules: pieceRules(x) })
}
function step(game: Simulation, inputs: unknown[] = []) {
  return game.stepFrame({
    version: 1,
    tick: game.state.tick + 1,
    hostSlot: 1,
    inputs,
    commands: [],
    events: [],
  })
}
let seq = 0
/** `[x, y, correr, segurando, pulo]`, como a aventura manda. */
function drive(game: Simulation, { x = 0, y = 0, run = false, hold = false, press = false } = {}) {
  return step(game, [
    {
      playerSlot: 1,
      seatEpoch: 1,
      seq: ++seq,
      tick: game.state.tick + 1,
      action: 'andar',
      values: [x, y, run ? 1 : 0, hold || press ? 1 : 0, press ? 1 : 0],
    },
  ])
}
const hero = (game: Simulation) => game.state.entities.find((e) => e.ownerSlot === 1)!
const global = (game: Simulation, id: string) =>
  game.state.globals.find((g) => g.fieldId === id)!.value as number

/** O ápice (altura acima do chão de partida) de um pulo com o botão segurado por `held` ticks. */
async function apex(held: number) {
  const game = await open(2)
  try {
    for (let tick = 0; tick < 5; tick++) drive(game)
    const ground = hero(game).position[1]
    let top = ground
    for (let tick = 0; tick < 40; tick++) {
      drive(game, { press: tick === 0, hold: tick < held })
      top = Math.max(top, hero(game).position[1])
    }
    return top - ground
  } finally {
    game.dispose()
  }
}

test('o corte do pulo: soltar o botão subindo corta a subida', async () => {
  const full = await apex(20)
  const tapped = await apex(1)
  // O ápice da campanha com o botão segurado é ~2,63 células.
  expect(full).toBeGreaterThan(2.5)
  expect(full).toBeLessThan(2.75)
  // Segurado só no tick do aperto (os dois passos dele sobem inteiros, ~0,42 célula); no tick
  // seguinte a subida cai para 85 px/s (mais v²/2g ≈ 0,43 célula).
  expect(tapped).toBeLessThan(1.1)
  expect(tapped).toBeGreaterThan(0.6)
  // No tick em que o pulo é solto, a subida é cortada no primeiro passo e só a gravidade segue.
  const game = await open(2)
  try {
    for (let tick = 0; tick < 5; tick++) drive(game)
    drive(game, { press: true })
    expect(hero(game).velocity[1]).toBeGreaterThan(CUT)
    drive(game)
    expect(hero(game).velocity[1]).toBeCloseTo(CUT - GRAVITY / 60, 9)
  } finally {
    game.dispose()
  }
})

test('o buffer do pulo: o aperto no ar, pouco antes de pousar, vale no pouso', async () => {
  const game = await open(2)
  try {
    for (let tick = 0; tick < 5; tick++) drive(game)
    const ground = hero(game).position[1]
    for (let tick = 0; tick < 18; tick++) drive(game, { press: tick === 0, hold: true })
    // Caindo: espera ficar a menos de 0,15 célula do chão e aperta (sem chão nem coiote).
    let guard = 0
    while (hero(game).position[1] - ground > 0.15 && guard++ < 60) drive(game)
    expect(hero(game).velocity[1]).toBeLessThan(0)
    expect(hero(game).position[1] - ground).toBeGreaterThan(0.01)
    drive(game, { press: true, hold: true })
    let rise = 0
    for (let tick = 0; tick < 12; tick++) {
      drive(game, { hold: true })
      rise = Math.max(rise, hero(game).position[1] - ground)
    }
    // O pulo saiu no pouso, sem outro aperto.
    expect(rise).toBeGreaterThan(1.5)
  } finally {
    game.dispose()
  }
})

test('correr anda mais rápido que andar', async () => {
  const game = await open(2)
  try {
    for (let tick = 0; tick < 5; tick++) drive(game)
    drive(game, { x: 1, run: true })
    expect(hero(game).velocity[0]).toBe(RUN)
    drive(game, { x: 1 })
    expect(hero(game).velocity[0]).toBe(MOVE)
  } finally {
    game.dispose()
  }
})

test('na água: andar a 0,6, afundar devagar, nadar para cima e pular a qualquer momento', async () => {
  const game = await open(2)
  try {
    for (let tick = 0; tick < 5; tick++) drive(game)
    // Anda até o centro ficar na água (x de 5 a 9).
    let guard = 0
    while (hero(game).position[0] < 6 && guard++ < 120) drive(game, { x: 1 })
    expect(hero(game).velocity[0]).toBeCloseTo(MOVE * 0.6, 12)
    // Nadar para cima: sem gravidade, na velocidade de nadar.
    drive(game, { y: 1 })
    expect(hero(game).velocity[1]).toBeCloseTo(SWIM, 12)
    for (let tick = 0; tick < 10; tick++) drive(game, { y: 1 })
    const high = hero(game).position[1]
    expect(high).toBeGreaterThan(STAND + 1)
    // Solto: a gravidade da água (180 px/s², bem menos que a de fora) freia a subida e afunda.
    for (let tick = 0; tick < 20; tick++) drive(game)
    expect(hero(game).velocity[1]).toBeLessThan(0)
    expect(hero(game).velocity[1]).toBeGreaterThan(-(180 / 16) * 0.5)
    // Pular dentro da água, sem chão: o pulo da água.
    drive(game, { press: true, hold: true })
    expect(hero(game).velocity[1]).toBeGreaterThan(WATER_JUMP - (180 / 16) * (2 / 60) - 1e-9)
    expect(hero(game).velocity[1]).toBeLessThanOrEqual(WATER_JUMP)
  } finally {
    game.dispose()
  }
})

test('na escada: sobe e desce com cima e baixo, sem gravidade; solto, cai', async () => {
  const game = await open(10)
  try {
    for (let tick = 0; tick < 5; tick++) drive(game)
    let guard = 0
    while (hero(game).position[0] < 12.2 && guard++ < 120) drive(game, { x: 1 })
    drive(game)
    for (let tick = 0; tick < 30; tick++) drive(game, { y: 1 })
    const up = hero(game).position[1]
    expect(up).toBeGreaterThan(STAND + 1.5)
    expect(hero(game).velocity[1]).toBeCloseTo(62 / 16, 12)
    drive(game, { y: -1 })
    expect(hero(game).velocity[1]).toBeCloseTo(-62 / 16, 12)
    for (let tick = 0; tick < 5; tick++) drive(game)
    expect(hero(game).velocity[1]).toBeLessThan(-62 / 16)
  } finally {
    game.dispose()
  }
})

test('a plataforma de passar por baixo: atravessa subindo e segura caindo', async () => {
  const game = await open(17)
  try {
    for (let tick = 0; tick < 5; tick++) drive(game)
    for (let tick = 0; tick < 40; tick++) drive(game, { press: tick === 0, hold: tick < 18 })
    // Em cima da plataforma (topo em y = 3), com o pé no topo.
    expect(hero(game).position[1] - HALF[1]).toBeCloseTo(3, 9)
    expect(hero(game).velocity[1]).toBe(0)
  } finally {
    game.dispose()
  }
})

test('a cabeçada é o contato com a caixa sólida; a zona encosta pela célula do centro', async () => {
  const game = await open(22)
  try {
    for (let tick = 0; tick < 5; tick++) drive(game)
    // Parado no chão, encostado nele: o chão não conta como contato do corpo de peças.
    expect(global(game, 'cabecadas')).toBe(0)
    for (let tick = 0; tick < 30; tick++) drive(game, { press: tick === 0, hold: tick < 18 })
    // Um tick de cabeçada (o bloco fica: as regras deste teste só contam).
    expect(global(game, 'cabecadas')).toBe(1)
    // Os espinhos (x de 26 a 27): o lado do corpo entra antes do centro, e só o centro conta.
    let guard = 0
    while (hero(game).position[0] + HALF[0] < 26.2 && guard++ < 120) drive(game, { x: 1 })
    expect(global(game, 'espinhos')).toBe(0)
    guard = 0
    while (hero(game).position[0] < 26.2 && guard++ < 120) drive(game, { x: 1 })
    drive(game)
    expect(global(game, 'espinhos')).toBeGreaterThan(0)
  } finally {
    game.dispose()
  }
})

test('o checkpoint guarda o controle, o buffer e o pulo segurado', async () => {
  const config = await load2dFixture()
  const game = await createSimulation({ ...config, rules: pieceRules(2) })
  const copy = await createSimulation({ ...config, rules: pieceRules(2) })
  try {
    for (let tick = 0; tick < 5; tick++) drive(game)
    drive(game, { x: 1, press: true, hold: true })
    copy.restore(game.checkpoint())
    for (let tick = 0; tick < 40; tick++) {
      const input = {
        playerSlot: 1,
        seatEpoch: 1,
        seq: ++seq,
        tick: game.state.tick + 1,
        action: 'andar',
        values: [1, 0, tick % 7 === 0 ? 1 : 0, tick < 6 ? 1 : 0, tick === 20 ? 1 : 0],
      }
      const frame = {
        version: 1,
        tick: game.state.tick + 1,
        hostSlot: 1,
        inputs: tick % 3 === 0 ? [input] : [],
        commands: [],
        events: [],
      }
      game.stepFrame(frame)
      copy.stepFrame(frame)
      expect(copy.state).toEqual(game.state)
    }
  } finally {
    game.dispose()
    copy.dispose()
  }
})

test('a validação recusa a zona fora da régua e o controle fora da faixa (Core e kernel)', async () => {
  const config = await load2dFixture()
  const zoneAt = (rules: Record<string, unknown>) =>
    (rules.entities as { id: string; [key: string]: unknown }[]).find((e) => e.id === 'agua')!
  const cases: [string, (rules: Record<string, unknown>) => void][] = [
    [
      'zona que não é sensora',
      (rules) => {
        ;(zoneAt(rules).physics as { sensor: boolean }).sensor = false
      },
    ],
    [
      'zona que anda',
      (rules) => {
        zoneAt(rules).bodyKind = 'kinematic'
      },
    ],
    [
      'zona de um jogador',
      (rules) => {
        zoneAt(rules).owner = 'player'
      },
    ],
    [
      'zona que não é caixa',
      (rules) => {
        const assets = rules.assets as { id: string }[]
        assets[assets.findIndex((a) => a.id === 'agua-forma')] = {
          kind: 'sphere',
          id: 'agua-forma',
          radius: 1,
        } as never
      },
    ],
  ]
  for (const [name, patch] of cases) {
    const rules = pieceRules(2, patch)
    expect(validateRules(rules).ok, name).toBe(false)
    await expect(createSimulation({ ...config, rules }), name).rejects.toBeDefined()
  }
  expect(validateRules(pieceRules(2)).ok).toBe(true)
  // Correr só vale 0 ou 1: o resto é recusado na entrada.
  const game = await createSimulation({ ...config, rules: pieceRules(2) })
  try {
    for (let tick = 0; tick < 3; tick++) drive(game)
    const result = step(game, [
      {
        playerSlot: 1,
        seatEpoch: 1,
        seq: ++seq,
        tick: game.state.tick + 1,
        action: 'andar',
        values: [1, 0, 0.5, 0, 0],
      },
    ])
    expect(result.outcomes[0]?.accepted).toBe(false)
  } finally {
    game.dispose()
  }
})

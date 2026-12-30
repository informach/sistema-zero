/**
 * Corpo de peças (`tile-platformer`, lote C2 do passo 3, 26/12/2026): o kernel resolve o corpo
 * contra as caixas paradas como o resolvedor de peças da campanha do Jogo 2D Avançado
 * (`native/src/tiles2d.rs`). A paridade tick a tick com a campanha real é a `controller-parity`
 * do Estúdio; aqui ficam a regra no kernel, a validação e o checkpoint.
 */
import { expect, test } from 'bun:test'
import { validateRules } from '@sistemazero/core/multiplayer'
import { createSimulation, type SimulationSession as Simulation } from '../src/session'
import { load2dFixture } from './fixtures/replay-2d'

const HALF = [12 / 16 / 2, 15 / 16 / 2] as const
const GRAVITY = 520 / 16
const MOVE = 82 / 16
// O pulo sai dentro do passo, depois da gravidade, como na campanha (MP-35): o impulso é o dela.
const JUMP = 205 / 16
const FALL = 900 / 16
const INSET = 1 / 16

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

/** Um chão de 40 células (y de 0 a 1), uma parede de duas células em x = 10 e o herói em x = 2. */
function tileRules(
  mode: 'cooperative' | 'turn-based' = 'cooperative',
  patch: (rules: Record<string, unknown>) => void = () => {},
) {
  const rules: Record<string, unknown> = {
    version: 1,
    abiVersion: 1,
    protocolVersion: 1,
    limitsVersion: 1,
    compilerVersion: '1.0.0',
    dimension: '2d',
    mode,
    enabledModes: [mode],
    phases: [
      {
        id: 'play',
        mode,
        turnDurationTicks: mode === 'turn-based' ? 30 : null,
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
      {
        id: 'parede',
        owner: 'world',
        bodyKind: 'static',
        controller: 'none',
        maxInstances: 1,
        fields: [],
        physics: physics(),
        colliders: collider('parede-forma'),
      },
    ],
    globals: [],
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
          { id: 'pulo', valueType: { kind: 'boolean' } },
        ],
        condition: { kind: 'literal', value: true },
        effects: [
          {
            kind: 'control',
            target: { kind: 'actor', definitionId: 'heroi' },
            axes: [
              { kind: 'argument', argumentId: 'x' },
              { kind: 'literal', value: 0 },
              { kind: 'literal', value: 0 },
            ],
            jump: { kind: 'argument', argumentId: 'pulo' },
          },
        ],
      },
    ],
    initialState: {
      entities: [
        ...[1, 2].map((slot) => ({
          entityId: slot,
          generation: 1,
          definitionId: 'heroi',
          ownerSlot: slot,
          position: [slot * 2 + HALF[0], 1 + HALF[1] + 1 / 16, 0],
          rotation: [0, 0, 0, 1],
          fields: [],
          playerBinding: true,
        })),
        // O chão em duas caixas lado a lado: a emenda fica em x = 20.
        ...[10, 30].map((x, index) => ({
          entityId: 10 + index,
          generation: 1,
          definitionId: 'chao',
          ownerSlot: null,
          position: [x, 0.5, 0],
          rotation: [0, 0, 0, 1],
          fields: [],
          playerBinding: false,
        })),
        {
          entityId: 20,
          generation: 1,
          definitionId: 'parede',
          ownerSlot: null,
          position: [12.5, 2, 0],
          rotation: [0, 0, 0, 1],
          fields: [],
          playerBinding: false,
        },
      ],
      globals: [],
    },
    assets: [
      { kind: 'box', id: 'heroi-forma', halfExtents: [HALF[0], HALF[1], 0] },
      { kind: 'box', id: 'chao-forma', halfExtents: [10, 0.5, 0] },
      { kind: 'box', id: 'parede-forma', halfExtents: [0.5, 1, 0] },
    ],
  }
  patch(rules)
  return rules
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
const hero = (game: Simulation, slot = 1) => {
  const entity = game.state.entities.find((e) => e.ownerSlot === slot)
  if (!entity) throw new Error(`Sem o herói da vaga ${slot}.`)
  return entity
}

test('parado, o corpo de peças afunda menos de 1 px no chão, como o herói da campanha', async () => {
  const config = await load2dFixture()
  const game = await createSimulation({ ...config, rules: tileRules() })
  try {
    const feet: number[] = []
    for (let tick = 0; tick < 60; tick++) {
      step(game)
      feet.push(hero(game).position[1] - HALF[1])
    }
    // A sonda de baixo fica 1 px para dentro: o pé desce abaixo do chão (y = 1), mas nunca 1 px.
    expect(Math.min(...feet)).toBeLessThan(1)
    expect(Math.min(...feet)).toBeGreaterThan(1 - INSET)
    expect(Math.max(...feet.slice(10))).toBeLessThanOrEqual(1)
  } finally {
    game.dispose()
  }
})

test('anda, pula e para na parede; o checkpoint guarda o estado do resolvedor', async () => {
  const config = await load2dFixture()
  const game = await createSimulation({ ...config, rules: tileRules() })
  let copy: Simulation | null = null
  try {
    let seq = 0
    const input = (x: number, pulo: number) => ({
      playerSlot: 1,
      seatEpoch: 1,
      seq: ++seq,
      tick: game.state.tick + 1,
      action: 'andar',
      values: [x, pulo],
    })
    for (let tick = 0; tick < 5; tick++) step(game)
    const ground = hero(game).position[1]
    step(game, [input(0, 1)])
    expect(hero(game).velocity[1]).toBeGreaterThan(0)
    let apex = ground
    // O pulo segurado até depois do ápice (solto antes, o corte da campanha corta a subida).
    for (let tick = 0; tick < 30; tick++) {
      step(game, [input(0, tick < 17 ? 1 : 0)])
      apex = Math.max(apex, hero(game).position[1])
    }
    // O ápice da campanha (a 60 Hz, o passo do pulo anda o impulso inteiro) é ~2,63 células; o
    // chão de partida varia até 1 px (o pé afundado) e o kernel é lido a 30 Hz.
    expect(apex - ground).toBeGreaterThan(2.5)
    expect(apex - ground).toBeLessThan(2.75)

    // O checkpoint no meio do caminho: a cópia segue igual, tick a tick.
    copy = await createSimulation({ ...config, rules: tileRules() })
    copy.restore(game.checkpoint())
    for (let tick = 0; tick < 60; tick++) {
      const frame = {
        version: 1,
        tick: game.state.tick + 1,
        hostSlot: 1,
        inputs: [input(1, 0)],
        commands: [],
        events: [],
      }
      game.stepFrame(frame)
      copy.stepFrame(frame)
      expect(copy.state).toEqual(game.state)
    }
    // A parede (x de 12 a 13) para o herói encostado nela; a velocidade do controle fica.
    expect(hero(game).position[0] + HALF[0]).toBeCloseTo(12, 9)
    expect(hero(game).velocity[0]).toBe(MOVE)
  } finally {
    game.dispose()
    copy?.dispose()
  }
})

test('na troca de vez, o corpo de peças para de andar e a queda continua', async () => {
  const config = await load2dFixture()
  const game = await createSimulation({ ...config, rules: tileRules('turn-based') })
  try {
    let seq = 0
    const input = (x: number, pulo: number) => ({
      playerSlot: 1,
      seatEpoch: 1,
      seq: ++seq,
      tick: game.state.tick + 1,
      action: 'andar',
      values: [x, pulo],
    })
    while (game.state.tick < 25) step(game)
    step(game, [input(1, 1)])
    while (game.state.tick < 29) step(game, [input(1, 1)])
    expect(hero(game).velocity[0]).toBe(MOVE)
    const result = game.stepFrame({
      version: 1,
      tick: 30,
      hostSlot: 1,
      inputs: [],
      commands: [],
      events: [
        {
          kind: 'turn-timeout',
          playerSlot: 1,
          seatEpoch: 1,
          expectedRevision: game.state.revision,
          deadlineTick: 30,
        },
      ],
    })
    expect(result.eventOutcomes[0]?.accepted).toBe(true)
    expect(game.state.currentPlayer).toBe(2)
    expect(hero(game).velocity[0]).toBe(0)
    // No ar, a queda é da física: ela continua depois da troca.
    expect(hero(game).velocity[1]).not.toBe(0)
    const x = hero(game).position[0]
    for (let tick = 0; tick < 20; tick++) step(game)
    // Sem andar: no pouso, a emenda de duas células pode empurrar menos de 1 px (a campanha também).
    expect(Math.abs(hero(game).position[0] - x)).toBeLessThan(INSET)
  } finally {
    game.dispose()
  }
})

test('no fim da rodada, o corpo de peças para de andar e a queda continua', async () => {
  // O fim da rodada solta o controle de tudo o que anda (29/12/2026, `turns::release_all`): depois
  // do fim, o kernel recusa a seta, inclusive a soltura, e o herói seguia andando para sempre.
  const rules = tileRules('cooperative', (value) => {
    ;(value.actions as unknown[]).push({
      id: 'fim',
      trigger: 'input',
      allowedRoles: ['player'],
      phaseIds: [],
      arguments: [],
      condition: { kind: 'literal', value: true },
      effects: [
        { kind: 'result', winner: { kind: 'literal', value: { kind: 'player-ref', slot: 1 } } },
      ],
    })
  })
  const config = await load2dFixture()
  const game = await createSimulation({ ...config, rules })
  try {
    let seq = 0
    const input = (action: string, values: number[]) => ({
      playerSlot: 1,
      seatEpoch: 1,
      seq: ++seq,
      tick: game.state.tick + 1,
      action,
      values,
    })
    while (game.state.tick < 25) step(game)
    // Anda e pula: no tick do fim, o herói está no ar e andando.
    for (let tick = 0; tick < 4; tick++) step(game, [input('andar', [1, 1])])
    expect(hero(game).velocity[0]).toBe(MOVE)
    expect(step(game, [input('fim', [])]).outcomes[0]?.accepted).toBe(true)
    expect(game.state.finished).toBe(true)
    expect(game.state.winner).toBe(1)
    const x = hero(game).position[0]
    for (let tick = 0; tick < 30; tick++) {
      // A seta segurada depois do fim continua recusada.
      expect(step(game, [input('andar', [1, 0])]).outcomes[0]?.accepted).toBe(false)
    }
    expect(hero(game).velocity[0]).toBe(0)
    // A queda é da física: o herói voltou ao chão (o pé a menos de 1 px dele) sem andar.
    expect(hero(game).position[1] - HALF[1]).toBeGreaterThan(1 - INSET)
    expect(hero(game).position[1] - HALF[1]).toBeLessThanOrEqual(1)
    expect(Math.abs(hero(game).position[0] - x)).toBeLessThan(INSET)
  } finally {
    game.dispose()
  }
})

test('a validação recusa o corpo de peças fora da régua (Core e kernel)', async () => {
  const config = await load2dFixture()
  const cases: [string, (rules: Record<string, unknown>) => void][] = [
    [
      'corpo dinâmico',
      (rules) => {
        ;(rules.entities as { bodyKind: string }[])[0]!.bodyKind = 'dynamic'
      },
    ],
    [
      'caixa maior que 8 células',
      (rules) => {
        ;(rules.assets as { halfExtents: number[] }[])[0]!.halfExtents = [9, 0.5, 0]
      },
    ],
    [
      'chão que não é caixa',
      (rules) => {
        ;(rules.assets as unknown[])[1] = { kind: 'sphere', id: 'chao-forma', radius: 0.5 }
      },
    ],
    [
      'no 3D',
      (rules) => {
        rules.dimension = '3d'
      },
    ],
  ]
  for (const [name, patch] of cases) {
    const rules = tileRules('cooperative', patch)
    expect(validateRules(rules).ok, name).toBe(false)
    await expect(createSimulation({ ...config, rules }), name).rejects.toBeDefined()
  }
  expect(validateRules(tileRules()).ok).toBe(true)
})

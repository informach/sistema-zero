import { expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'
import {
  projectRoomOutput,
  ROOM_EVENT_PRIVATE_KEYS,
  ROOM_EVENT_PUBLIC_KEYS,
} from './output-projection'
import type {
  ActionDefinition,
  EntityDefinition,
  RuleEffect,
  RulesArtifact,
} from './rule-bindings.generated'

const physics = {
  sensor: false,
  gravityScale: 0,
  friction: 0.5,
  restitution: 0,
  linearDamping: 0,
  angularDamping: 0,
  moveSpeed: 5,
  jumpSpeed: 7,
  maxSpeed: 20,
}

function entity(
  id: string,
  maxInstances: number,
  extra: Partial<EntityDefinition> = {},
): EntityDefinition {
  return {
    id,
    owner: 'world',
    bodyKind: 'dynamic',
    controller: 'none',
    maxInstances,
    fields: [],
    physics,
    colliders: [],
    ...extra,
  }
}

/** Um jogo 2D cooperativo pequeno: quatro heróis e algumas moedas. */
function rules(entities: EntityDefinition[], actions: ActionDefinition[] = []): RulesArtifact {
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
    entities,
    globals: [
      {
        id: 'placar',
        scope: 'public',
        valueType: { kind: 'number', minimum: 0, maximum: 1000 },
        initialValue: 0,
      },
    ],
    teams: [],
    objectives: [],
    actions,
    initialState: { entities: [], globals: [] },
    assets: [],
  }
}

const hero = (fields: EntityDefinition['fields'] = []) =>
  entity('heroi', 4, { owner: 'player', controller: 'top-down', fields })
const coin = (count: number, extra: Partial<EntityDefinition> = {}) =>
  entity('moeda', count, { bodyKind: 'static', ...extra })

const action = (
  id: string,
  trigger: ActionDefinition['trigger'],
  effects: RuleEffect[],
): ActionDefinition => ({
  id,
  trigger,
  allowedRoles: ['host', 'player'],
  phaseIds: ['play'],
  arguments: [],
  condition: { kind: 'literal', value: true },
  effects,
})
const spawn = (definitionId: string): RuleEffect => ({
  kind: 'spawn',
  definitionId,
  owner: null,
  position: [
    { kind: 'literal', value: 0 },
    { kind: 'literal', value: 0 },
    { kind: 'literal', value: 0 },
  ],
  fields: [],
  bindPlayer: false,
})

test('o jogo pequeno cabe no teto e a conta usa o ritmo das entregas das quatro pessoas', () => {
  const projection = projectRoomOutput(rules([hero(), coin(4)]))
  expect(projection.fits).toBe(true)
  expect(projection.limitBytesPerSecond).toBe(limits.roomOutputBytesPerSecond)
  expect(projection.snapshotsPerSecond).toBe(limits.deltaHz * limits.playersPerRoom)
  expect(projection.bytesPerSecond).toBeLessThanOrEqual(limits.roomOutputBytesPerSecond)
  // Com deltas a sala manda menos que com o retrato inteiro em toda entrega (o protocolo 1).
  expect(projection.bytesPerSecond).toBeLessThan(projection.fullBytesPerSecond)
  expect(projection.deltaBytes).toBeLessThan(projection.snapshotBytes)
})

test('o protocolo 1 continua na conta: o retrato inteiro de cada pessoa em toda entrega', () => {
  const projection = projectRoomOutput(rules([hero(), coin(4)]))
  // O envelope e o público vão às quatro pessoas; o privado de cada instância, a uma.
  expect(projection.fullBytesPerSecond % limits.deltaHz).toBe(0)
  expect(projection.fullBytesPerSecond).toBeGreaterThan(
    projection.snapshotBytes * limits.deltaHz * (limits.playersPerRoom - 1),
  )
})

test('o que não pode mudar vai só pelo número; o que se mexe pesa em todo delta', () => {
  const base = projectRoomOutput(rules([hero()])).bytesPerSecond
  const still = projectRoomOutput(rules([hero(), coin(32)])).bytesPerSecond - base
  const moving = projectRoomOutput(rules([hero(), entity('bola', 32)])).bytesPerSecond - base
  // 32 moedas paradas: o retrato de referência e o número delas nos deltas.
  expect(moving).toBeGreaterThan(still * 3)
  // O retrato de referência sozinho já pesa: a moeda parada não é de graça.
  const reference = projectRoomOutput(rules([hero(), coin(32)])).snapshotBytes
  expect(still).toBeGreaterThan(
    (reference - projectRoomOutput(rules([hero()])).snapshotBytes) * limits.playersPerRoom,
  )
})

test('o campo que um efeito escreve entra no delta; o campo que ninguém escreve, não', () => {
  const field = {
    id: 'pego',
    scope: 'public' as const,
    valueType: { kind: 'boolean' as const },
    initialValue: false,
  }
  const quiet = projectRoomOutput(rules([hero(), coin(8, { fields: [field] })])).bytesPerSecond
  const written = projectRoomOutput(
    rules(
      [hero(), coin(8, { fields: [field] })],
      [
        action('pegar', 'input', [
          {
            kind: 'set-entity',
            target: { kind: 'player', definitionId: 'moeda', player: { kind: 'actor' } },
            fieldId: 'pego',
            value: { kind: 'literal', value: true },
          } as unknown as RuleEffect,
        ]),
      ],
    ),
  ).bytesPerSecond
  expect(written).toBeGreaterThan(quiet)
})

test('quem nasce por regra automática pode nascer em todo delta; por ação, no ritmo das ações', () => {
  const sparks = () => entity('faisca', 8, { bodyKind: 'static' })
  const none = projectRoomOutput(rules([hero(), sparks()])).bytesPerSecond
  const byCommand = projectRoomOutput(
    rules([hero(), sparks()], [action('soltar', 'input', [spawn('faisca')])]),
  ).bytesPerSecond
  const byTick = projectRoomOutput(
    rules([hero(), sparks()], [action('nascer', 'tick', [spawn('faisca')])]),
  ).bytesPerSecond
  expect(byCommand).toBeGreaterThan(none)
  expect(byTick).toBeGreaterThan(byCommand)
})

test('as chaves da rodada, da vez e de quem está na sala não entram no ritmo (saem com o efeito)', () => {
  // Mudam só num acontecimento da sala, como os efeitos, e cabem na rajada.
  expect(ROOM_EVENT_PUBLIC_KEYS).toContain('players')
  expect(ROOM_EVENT_PUBLIC_KEYS).toContain('round')
  expect(ROOM_EVENT_PUBLIC_KEYS).not.toContain('tick')
  expect(ROOM_EVENT_PUBLIC_KEYS).not.toContain('globals')
  expect(ROOM_EVENT_PRIVATE_KEYS).toEqual(['seatEpoch'])
})

test('o jogo com coisas demais se mexendo passa do teto e aponta o modelo que mais pesa', () => {
  const projection = projectRoomOutput(
    rules([hero(), coin(32), entity('faisca', 48), entity('bola', 8)]),
  )
  expect(projection.fits).toBe(false)
  expect(projection.bytesPerSecond).toBeGreaterThan(limits.roomOutputBytesPerSecond)
  expect(projection.definitions.map((d) => d.definitionId)).toEqual([
    'faisca',
    'bola',
    'heroi',
    'moeda',
  ])
  expect(projection.definitions[0]).toMatchObject({ definitionId: 'faisca', instances: 48 })
})

test('o teto separa exatamente: uma instância a mais passa a recusar', () => {
  let fits = 0
  while (projectRoomOutput(rules([hero(), entity('bola', fits + 1)])).fits) fits++
  expect(fits).toBeGreaterThan(0)
  expect(projectRoomOutput(rules([hero(), entity('bola', fits)])).fits).toBe(true)
  expect(projectRoomOutput(rules([hero(), entity('bola', fits + 1)])).fits).toBe(false)
})

test('cada instância pesa nas quatro telas; o campo do dono, só na tela do dono', () => {
  const base = projectRoomOutput(rules([hero()])).bytesPerSecond
  const ball = projectRoomOutput(rules([hero(), entity('bola', 1)])).bytesPerSecond - base
  // A mesma entidade vai no público das quatro pessoas.
  expect(ball % limits.playersPerRoom).toBe(0)
  const owner = {
    id: 'ficha',
    scope: 'owner' as const,
    valueType: { kind: 'boolean' as const },
    initialValue: false,
  }
  const visible = { ...owner, id: 'vida', scope: 'public' as const }
  const withOwner = projectRoomOutput(rules([hero([owner])])).bytesPerSecond - base
  const withPublic = projectRoomOutput(rules([hero([visible])])).bytesPerSecond - base
  expect(withOwner).toBeGreaterThan(0)
  // O público vai às quatro telas; o do dono, uma vez por instância.
  expect(withPublic).toBeGreaterThan(withOwner * (limits.playersPerRoom - 1))
  // O campo do servidor nunca sai da sala.
  const hidden = { ...owner, id: 'segredo', scope: 'server' as const }
  expect(projectRoomOutput(rules([hero([hidden])])).bytesPerSecond).toBe(base)
})

test('a projeção cresce com as instâncias, os campos e os nomes, nunca diminui', () => {
  for (const make of [(count: number) => coin(count), (count: number) => entity('bola', count)]) {
    let last = 0
    for (const count of [0, 1, 2, 8, 32, 64]) {
      const next = projectRoomOutput(rules([hero(), make(count)])).bytesPerSecond
      expect(next).toBeGreaterThanOrEqual(last)
      last = next
    }
  }
  const short = projectRoomOutput(rules([hero(), entity('m', 8)])).bytesPerSecond
  const long = projectRoomOutput(rules([hero(), entity('moeda-dourada-do-castelo', 8)]))
  expect(long.bytesPerSecond).toBeGreaterThan(short)
})

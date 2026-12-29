import { expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'
import { projectRoomOutput } from './output-projection'
import type { EntityDefinition, RulesArtifact } from './rule-bindings.generated'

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
function rules(entities: EntityDefinition[]): RulesArtifact {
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
    actions: [],
    initialState: { entities: [], globals: [] },
    assets: [],
  }
}

const hero = (fields: EntityDefinition['fields'] = []) =>
  entity('heroi', 4, { owner: 'player', controller: 'top-down', fields })

test('o jogo pequeno cabe no teto e a conta usa o ritmo normal das quatro pessoas', () => {
  const projection = projectRoomOutput(rules([hero(), entity('moeda', 4, { bodyKind: 'static' })]))
  expect(projection.fits).toBe(true)
  expect(projection.limitBytesPerSecond).toBe(limits.roomOutputBytesPerSecond)
  expect(projection.snapshotsPerSecond).toBe(limits.deltaHz * limits.playersPerRoom)
  expect(projection.bytesPerSecond).toBeLessThanOrEqual(limits.roomOutputBytesPerSecond)
})

test('o jogo com coisas demais ao mesmo tempo passa do teto e aponta o modelo que mais pesa', () => {
  const projection = projectRoomOutput(
    rules([hero(), entity('moeda', 64, { bodyKind: 'static' }), entity('faisca', 8)]),
  )
  expect(projection.fits).toBe(false)
  expect(projection.bytesPerSecond).toBeGreaterThan(limits.roomOutputBytesPerSecond)
  expect(projection.definitions.map((d) => d.definitionId)).toEqual(['moeda', 'faisca', 'heroi'])
  expect(projection.definitions[0]).toMatchObject({ definitionId: 'moeda', instances: 64 })
})

test('o teto separa exatamente: uma instância a mais passa a recusar', () => {
  let fits = 0
  while (projectRoomOutput(rules([hero(), entity('moeda', fits + 1)])).fits) fits++
  expect(fits).toBeGreaterThan(0)
  expect(projectRoomOutput(rules([hero(), entity('moeda', fits)])).fits).toBe(true)
  expect(projectRoomOutput(rules([hero(), entity('moeda', fits + 1)])).fits).toBe(false)
})

test('cada instância pesa nas quatro telas; o campo do dono, só na tela do dono', () => {
  const base = projectRoomOutput(rules([hero()])).bytesPerSecond
  const coin = projectRoomOutput(rules([hero(), entity('moeda', 1)])).bytesPerSecond - base
  // A mesma entidade vai no público das quatro pessoas.
  expect(coin % (limits.playersPerRoom * limits.deltaHz)).toBe(0)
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
  let last = 0
  for (const count of [0, 1, 2, 8, 32, 64]) {
    const next = projectRoomOutput(rules([hero(), entity('moeda', count)])).bytesPerSecond
    expect(next).toBeGreaterThanOrEqual(last)
    last = next
  }
  const short = projectRoomOutput(rules([hero(), entity('m', 8)])).bytesPerSecond
  const long = projectRoomOutput(rules([hero(), entity('moeda-dourada-do-castelo', 8)]))
  expect(long.bytesPerSecond).toBeGreaterThan(short)
})

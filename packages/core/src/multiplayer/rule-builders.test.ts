import { expect, test } from 'bun:test'
import { buildMultiplayerRuleNode, MultiplayerRuleBuilderError } from './rule-builders'

test('expressões sem parâmetros recusam dados extras e produzem os nós canônicos', () => {
  expect(buildMultiplayerRuleNode('my_player', {})).toEqual({
    kind: 'player',
    source: 'actor',
    iteratorId: null,
  })
  expect(buildMultiplayerRuleNode('current_player', {})).toEqual({
    kind: 'player',
    source: 'current-turn',
    iteratorId: null,
  })
  for (const operation of [
    'my_player',
    'player_count',
    'current_player',
    'is_my_turn',
    'start_round',
    'end_round',
  ]) {
    for (const argument of [null, [], { unexpected: true }])
      expect(() => buildMultiplayerRuleNode(operation, argument)).toThrow(
        MultiplayerRuleBuilderError,
      )
  }
})

test('o laço mantém o corpo e exige o mesmo limite global de quatro jogadores', () => {
  const body = [{ kind: 'round', operation: 'start' }]
  const argument = { iteratorId: 'p', body }
  expect(buildMultiplayerRuleNode('for_each_player', argument)).toEqual({
    kind: 'for-players',
    ...argument,
    maxIterations: 4,
  })
  expect(argument).toEqual({ iteratorId: 'p', body: [{ kind: 'round', operation: 'start' }] })
  expect(buildMultiplayerRuleNode('for_each_player', { ...argument, maxIterations: 4 })).toEqual({
    kind: 'for-players',
    ...argument,
    maxIterations: 4,
  })
  for (const maxIterations of [0, 1, 3, 5, -1, Infinity, '4', null])
    expect(() =>
      buildMultiplayerRuleNode('for_each_player', { ...argument, maxIterations }),
    ).toThrow(MultiplayerRuleBuilderError)
})

test('referências e política de dono são preservadas sem mudar a entrada ou aceitar um kind autoral', () => {
  const argument = {
    target: { kind: 'actor', definitionId: 'hero' },
    player: { kind: 'literal', value: 1 },
    ownerPolicy: 'transfer-private',
  }
  const before = structuredClone(argument)
  expect(buildMultiplayerRuleNode('bind_player', argument)).toEqual({
    kind: 'bind-player',
    ...before,
  })
  expect(argument).toEqual(before)
  const control = {
    target: argument.target,
    axes: [{ kind: 'literal', value: 1 }],
    jump: { kind: 'literal', value: false },
  }
  expect(buildMultiplayerRuleNode('use_player_controls', control)).toEqual({
    kind: 'control',
    ...control,
  })
  expect(() => buildMultiplayerRuleNode('bind_player', { ...argument, kind: 'spawn' })).toThrow(
    MultiplayerRuleBuilderError,
  )
})

test('operações de apresentação e nomes desconhecidos não viram efeitos de regra', () => {
  for (const operation of [
    'request_action',
    'when_started',
    'follow_player',
    'round_result',
    'configure',
    'unknown',
  ])
    expect(() => buildMultiplayerRuleNode(operation, {})).toThrow(
      'Este bloco precisa ficar na apresentação ou na declaração do jogo.',
    )
})

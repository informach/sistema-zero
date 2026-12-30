import { expect, test } from 'bun:test'
import { buildMultiplayerRuleNode } from '@sistemazero/core/multiplayer'
import rules from '../../multiplayer-sim/tests/fixtures/2d-race.json'
import { AuthoringRulesError, createAuthoringRules } from '../src/authoring/rules'

test('declarações do SDK conferem os dados aprovados, sem modificar o artefato', () => {
  const original = structuredClone(rules)
  const api = createAuthoringRules(rules, () => {})
  const { actions, globals, objectives, ...configuration } = rules
  api.configure({ ...configuration, globals: [], objectives: [] })
  for (const field of globals) api.defineShared(field)
  for (const objective of objectives) api.defineObjective(objective)
  for (const { condition, ...action } of actions) api.action({ ...action, when: condition })
  expect(rules).toEqual(original)
  expect(Object.isFrozen(api)).toBe(true)
  expect(api.define_action_rule).toBe(api.action)
  expect(api.define_shared).toBe(api.defineShared)
  expect(api.my_player).toBe(api.myPlayer)
})

test('fases que leem a meta e o valor declarados depois do configurar conferem (MP-51, híbridos)', () => {
  // Como nos exemplos híbridos: a fase muda quando a meta completa e quando um valor da sala chega
  // ao número de jogadores. O programa configura primeiro e declara o valor e a meta depois.
  const phased = {
    ...rules,
    globals: [
      ...rules.globals,
      {
        id: 'escolhas',
        scope: 'public',
        valueType: { kind: 'number', minimum: 0, maximum: 4 },
        initialValue: 0,
      },
    ],
    phases: [
      {
        ...rules.phases[0]!,
        nextPhaseId: 'vez',
        transition: { kind: 'objective-completed', objectiveId: rules.objectives[0]!.id },
      },
      {
        ...rules.phases[0]!,
        id: 'vez',
        nextPhaseId: null,
        transition: {
          kind: 'binary',
          op: 'eq',
          left: { kind: 'global', fieldId: 'escolhas' },
          right: { kind: 'player-count' },
        },
      },
    ],
  }
  const api = createAuthoringRules(phased, () => {})
  const { actions, globals, objectives, ...configuration } = phased
  api.configure(configuration)
  for (const field of globals) api.defineShared(field)
  for (const objective of objectives) api.defineObjective(objective)
  for (const { condition, ...action } of actions) api.action({ ...action, when: condition })
  // Uma fase divergente continua recusada.
  expect(() =>
    api.configure({
      ...configuration,
      phases: [{ ...configuration.phases[0]!, nextPhaseId: null }, configuration.phases[1]!],
    }),
  ).toThrow(AuthoringRulesError)
  // Uma meta ou um valor declarado com outro dado também.
  expect(() =>
    api.configure({ ...configuration, objectives: [{ ...objectives[0]!, target: 999 }] }),
  ).toThrow(AuthoringRulesError)
})

test('configuração, ação, campo e objetivo divergentes não viram uma atualização do kernel', () => {
  const api = createAuthoringRules(rules, () => {})
  const { actions, ...configuration } = rules
  const { condition, ...action } = actions[0]!
  for (const changed of [
    { ...configuration, compilerVersion: 'futuro' },
    { ...configuration, dimension: '3d' },
    { ...configuration, actions: [] },
    { ...configuration, privateSeed: [1, 2, 3, 4] },
  ])
    expect(() => api.configure(changed)).toThrow(AuthoringRulesError)
  expect(() => api.action({ ...action, when: condition, id: 'outro' })).toThrow(AuthoringRulesError)
  expect(() => api.action({ ...action, condition })).toThrow(AuthoringRulesError)
  expect(() => api.defineShared({ ...rules.globals[0], initialValue: 999 })).toThrow(
    AuthoringRulesError,
  )
  expect(() => api.defineObjective({ ...rules.objectives[0], target: 999 })).toThrow(
    AuthoringRulesError,
  )
})

test('a captura não executa getters e recusa dados fora do orçamento ou listas esparsas', () => {
  const api = createAuthoringRules(rules, () => {})
  let calls = 0
  const malicious = Object.defineProperty({}, 'id', {
    enumerable: true,
    get() {
      calls++
      return 'coin'
    },
  })
  expect(() => api.defineShared(malicious)).toThrow()
  expect(calls).toBe(0)
  expect(() => api.bindPlayer({ target: Array(2) })).toThrow()
  expect(() => api.spawnShared({ value: 'x'.repeat(262145) })).toThrow()
})

test('os 19 construtores delegam ao Core e o descarte recusa declarações e valores', () => {
  let alive = true
  const api = createAuthoringRules(rules, () => {
    if (!alive) throw new Error('execução encerrada')
  })
  const builders: [string, (arg?: unknown) => unknown, unknown][] = [
    ['my_player', api.myPlayer, {}],
    ['player_count', api.playerCount, {}],
    ['current_player', api.currentPlayer, {}],
    ['is_my_turn', api.isMyTurn, {}],
    ['is_connected', api.isConnected, { player: 1 }],
    ['shared_value', api.sharedValue, { fieldId: 'counter' }],
    ['team_score', api.teamScore, { teamId: 'family' }],
    ['for_each_player', api.forEachPlayer, { iteratorId: 'p', body: [] }],
    ['bind_player', api.bindPlayer, { player: 1 }],
    ['spawn_shared', api.spawnShared, { definitionId: 'coin' }],
    ['set_shared', api.setShared, { fieldId: 'counter', value: 1 }],
    ['set_team', api.setTeam, { player: 1, teamId: 'family' }],
    ['set_team_score', api.setTeamScore, { teamId: 'family', value: 1 }],
    ['confirm_point', api.confirmPoint, { teamId: 'family', value: 1 }],
    ['use_player_controls', api.usePlayerControls, { axes: [1, 0, 0] }],
    ['start_round', api.startRound, {}],
    ['end_round', api.endRound, {}],
    ['pass_turn', api.passTurn, { player: 2 }],
    ['declare_winner', api.declareWinner, { winner: 1 }],
  ]
  for (const [operation, call, argument] of builders) {
    const before = structuredClone(argument)
    expect(call(argument)).toEqual(buildMultiplayerRuleNode(operation, argument))
    expect(argument).toEqual(before)
  }
  expect(() => api.forEachPlayer({ maxIterations: 5, body: [] })).toThrow()
  expect(() => api.myPlayer({ player: 2 })).toThrow()
  expect(() => api.endRound({ winner: 1 })).toThrow()
  alive = false
  expect(() => api.myPlayer()).toThrow('execução encerrada')
  expect(() => api.defineShared(rules.globals[0])).toThrow('execução encerrada')
})

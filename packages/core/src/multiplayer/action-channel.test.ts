import { expect, test } from 'bun:test'
import race from '../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { multiplayerActionChannel } from './action-channel'
import type { ActionDefinition, RuleEffect } from './rule-bindings.generated'
import { validateRules } from './rules'

const checked = validateRules(race)
if (!checked.ok) throw new Error('Fixture inválida')
const move = checked.value.actions.find((action) => action.id === 'move')
const collect = checked.value.actions.find((action) => action.id === 'collect')
if (!move || !collect) throw new Error('Faltam as ações da fixture')
const movement: ActionDefinition = move
const scoring: ActionDefinition = collect
const literal = { kind: 'literal', value: true } as const
const branch = (
  onTrue: readonly RuleEffect[],
  onFalse: readonly RuleEffect[] = [],
): RuleEffect => ({ kind: 'if', condition: literal, onTrue, onFalse })

test('movimento real fica no canal contínuo e coleta no canal confiável', () => {
  expect(multiplayerActionChannel(movement)).toBe('movement')
  expect(multiplayerActionChannel(scoring)).toBe('command')
  expect(multiplayerActionChannel({ ...movement, effects: [] })).toBe('command')
})

test('só ações de entrada podem ser pedidas pelo programa', () => {
  for (const trigger of [
    'tick',
    'started',
    'player-joined',
    'player-left',
    'phase-entered',
    'round-started',
    'round-ended',
  ] as const)
    expect(multiplayerActionChannel({ ...movement, trigger })).toBeNull()
})

test('controle dentro das decisões e repetições mantém o canal de movimento', () => {
  const variants: readonly RuleEffect[][] = [
    [branch(movement.effects)],
    [branch([], movement.effects)],
    [
      {
        kind: 'for-players',
        iteratorId: 'pessoa',
        maxIterations: 4,
        body: [branch(movement.effects)],
      },
    ],
    [
      {
        kind: 'for-entities',
        iteratorId: 'objeto',
        definitionId: 'hero',
        maxIterations: 4,
        body: [branch([], movement.effects)],
      },
    ],
  ]
  for (const effects of variants)
    expect(multiplayerActionChannel({ ...movement, effects })).toBe('movement')
})

test('um efeito de coleta escondido em qualquer ramo exige comando', () => {
  const variants: readonly RuleEffect[][] = [
    [...movement.effects, ...scoring.effects],
    [branch(movement.effects, scoring.effects)],
    [branch(scoring.effects, movement.effects)],
    [
      {
        kind: 'for-players',
        iteratorId: 'pessoa',
        maxIterations: 4,
        body: [branch(movement.effects, scoring.effects)],
      },
    ],
    [
      {
        kind: 'for-entities',
        iteratorId: 'objeto',
        definitionId: 'hero',
        maxIterations: 4,
        body: scoring.effects,
      },
    ],
  ]
  for (const effects of variants)
    expect(multiplayerActionChannel({ ...movement, effects })).toBe('command')
})

test('rodada, vitória, reação e troca de estado nunca viram movimento', () => {
  const effects: readonly RuleEffect[] = [
    { kind: 'round', operation: 'start' },
    { kind: 'result', winner: null },
    { kind: 'reaction', choiceId: 1 },
    { kind: 'set-global', fieldId: 'pontos', value: { kind: 'literal', value: 1 } },
    { kind: 'set-score', teamId: 'familia', value: { kind: 'literal', value: 1 } },
  ]
  for (const effect of effects)
    expect(multiplayerActionChannel({ ...movement, effects: [...movement.effects, effect] })).toBe(
      'command',
    )
})

import { expect, test } from 'bun:test'
import { validateRules } from '@sistemazero/core/multiplayer'
import raw from '../../multiplayer-sim/tests/fixtures/2d-race.json'
import { confirmedProjection } from '../src/prediction/reconcile'
import { fixture } from './support/bridge-fixture'

const checked = validateRules(raw)
if (!checked.ok) throw new Error('Regras reais da fixture inválidas')
const rules = checked.value

test('a projeção real do kernel conserva os participantes e os objetivos declarados', async () => {
  const data = await fixture()
  for (const state of data.states) expect(confirmedProjection(state, rules)).toEqual(state)
})

test('participantes e épocas incoerentes não podem alimentar consultas ou eventos autorais', async () => {
  const { one } = await fixture()
  for (const patch of [
    { players: [1, 1, 3, 4] },
    { players: [2, 3, 4] },
    { seatEpochs: [one.publicState.seatEpochs[0]!, one.publicState.seatEpochs[0]!] },
    { players: [1, 3, 4], currentPlayer: 2 },
    { players: [1, 3, 4], hostSlot: 2 },
  ]) {
    expect(() =>
      confirmedProjection({ ...one, publicState: { ...one.publicState, ...patch } }, rules),
    ).toThrow('PROTOCOL_MISMATCH')
  }
})

test('placares e objetivos precisam corresponder à definição pública completa', async () => {
  const { one } = await fixture()
  const team = one.publicState.teams[0]!,
    goal = one.publicState.objectives[0]!
  for (const patch of [
    { teams: [] },
    { teams: [team, team] },
    { teams: [{ ...team, teamId: 'not-declared' }] },
    { teams: [{ ...team, players: [1, 1] }] },
    { objectives: [] },
    { objectives: [goal, goal] },
    { objectives: [{ ...goal, objectiveId: 'not-declared' }] },
    { objectives: [{ ...goal, target: goal.target + 1 }] },
    { objectives: [{ ...goal, completed: true }] },
    { objectives: [{ ...goal, progress: goal.target + 1 }] },
  ])
    expect(() =>
      confirmedProjection({ ...one, publicState: { ...one.publicState, ...patch } }, rules),
    ).toThrow('PROTOCOL_MISMATCH')
})

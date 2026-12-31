import { expect, test } from 'bun:test'
import { confirmedFamilyInterests } from '@sistemazero/core/learning'
import { changeState, initialState } from '../../src/application/learning/course-tools'

test('mapa vale só para a primeira ficha e a ferramenta não substitui respostas', () => {
  const legacy = confirmedFamilyInterests({ ed: 7, passo: 2, tema: 7, segundo: 0, usos: 1 })
  const add = {
    action: 'add',
    data: { nome: { first: 'Lara', pronoun: 'ela' }, idade: 7 },
  } as const
  let state = changeState(initialState(legacy?.topics), add, 'a')
  state = changeState(state, { action: 'first', child: state.active!, data: { assunto: [1] } }, 'b')
  state = changeState(state, add, 'c')
  expect(state.children.map((c) => c.answers.assunto)).toEqual([[7, 0], undefined])
  expect(initialState([8]).legacy).toBeUndefined()
  expect(() => changeState(state, { action: 'select', child: 'outro' }, 'd')).toThrow()
})

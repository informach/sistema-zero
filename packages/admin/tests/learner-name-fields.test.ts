import { expect, test } from 'bun:test'
import {
  learnerNameDraft,
  learnerNameOf,
  learnerNameProblem,
} from '../src/app/admin/bibliotecas/learner-name-fields'

const nome = {
  title: 'A Ilha dos Bichinhos',
  invitation: 'Vamos brincar?',
  label: 'Matemática · 1 de 3',
}

test('o nome para a criança vai inteiro ou não vai', () => {
  expect(learnerNameOf(learnerNameDraft(null))).toBeNull()
  expect(learnerNameProblem(learnerNameDraft(null))).toBeUndefined()
  expect(learnerNameOf(learnerNameDraft(nome))).toEqual(nome)
  expect(learnerNameProblem(learnerNameDraft(nome))).toBeUndefined()
  expect(learnerNameProblem({ ...nome, invitation: '  ' })).toContain('deixe os três vazios')
})

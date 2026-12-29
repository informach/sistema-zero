import { expect, test } from 'bun:test'
import { muralSortsFor, sortQuery } from '../src/components/kids/mural-sort'

test('Minha turma vira o filtro da turma; com turma, ela vem primeiro e "Toda a faixa" depois', () => {
  expect(sortQuery('turma', '?')).toBe('?turma=1')
  expect(sortQuery('turma', '&')).toBe('&turma=1')
  expect(sortQuery('activity', '?')).toBe('')
  expect(muralSortsFor(true).map((option) => option.label)).toEqual([
    'Minha turma',
    'Toda a faixa',
    'Mais jogados',
    'Novidades',
  ])
  expect(muralSortsFor(false).some((option) => option.value === 'turma')).toBe(false)
})

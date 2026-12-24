import { expect, test } from 'bun:test'
import type { PensaProjectListItem } from '@sistemazero/core/pensa'
import { andamentoDoPlano } from './ExploradorPlanos'

const plano = (extra: Partial<PensaProjectListItem>, paused = false) =>
  ({
    project: { paused },
    lifecycle: 'building',
    needsReview: 0,
    completedMissions: 0,
    totalMissions: 5,
    ...extra,
  }) as PensaProjectListItem

test('onde o plano está, numa frase', () => {
  expect(andamentoDoPlano(plano({ completedMissions: 1 }))).toBe('Passo 2 de 5')
  expect(andamentoDoPlano(plano({ completedMissions: 5 }))).toBe('Passo 5 de 5')
  expect(andamentoDoPlano(plano({ needsReview: 1 }))).toBe('Um passo para conferir de novo')
  expect(andamentoDoPlano(plano({ lifecycle: 'completed' }))).toBe('Todos os passos prontos!')
  expect(andamentoDoPlano(plano({ totalMissions: 0 }))).toBe('O plano está começando')
  expect(andamentoDoPlano(plano({}, true))).toBe('Pausado por enquanto')
})

import { expect, test } from 'bun:test'
import {
  removalDate,
  removalWarning,
} from '../src/app/(app)/minha-familia/_components/learner-removal'

/** Exclusão do perfil da criança: o aviso diz o que some, o prazo e que depois não há volta. */
test('o aviso fala de tudo o que some, dos 7 dias e de que depois não há volta', () => {
  const text = removalWarning('Bia')
  for (const part of [
    'progresso',
    'projetos',
    'jogos publicados',
    'Arquipélago',
    '7 dias',
    'não há volta',
  ])
    expect(text).toContain(part)
  expect(text).not.toMatch(/\bdela\b|\bdele\b/)
})

test('a data do apagamento sai no dia de São Paulo', () => {
  expect(removalDate('2026-12-14T02:00:00.000Z')).toBe('13 de dezembro')
})

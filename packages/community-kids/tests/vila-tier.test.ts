import { expect, test } from 'bun:test'
import {
  VILA_AVANCADO,
  VILA_INTERMEDIARIO,
  VILA_MISSOES,
  vilaTitle,
} from '@sistemazero/core/activity-games/vila'
import { vilaNumber, vilaTier } from '../src/components/kids/explorador/vila-progress'

test('O mapa identifica o nível na primeira página e recusa um acervo misto ou antigo', () => {
  const advanced = VILA_AVANCADO.map((g) => ({ title: vilaTitle(g.title, 'avancado') }))
  const basic = VILA_MISSOES.map((g) => ({ title: vilaTitle(g.title) }))
  const intermediate = VILA_INTERMEDIARIO.map((g) => ({
    title: vilaTitle(g.title, 'intermediario'),
  }))
  for (const [items, tier] of [
    [advanced, 'avancado'],
    [basic, 'basico'],
    [intermediate, 'intermediario'],
  ] as const) {
    expect(vilaTier(items.slice(0, 20))).toBe(tier)
    expect(vilaTier(items)).toBe(tier)
    expect(items.map((i) => vilaNumber(i.title))).toEqual(
      Array.from({ length: 44 }, (_, i) => i + 1),
    )
  }
  expect(vilaTier([...intermediate.slice(0, 20), ...advanced.slice(20)])).toBeUndefined()
  expect(vilaTier([])).toBeUndefined()
  expect(vilaTier([...basic.slice(0, 20), ...intermediate.slice(20)])).toBeUndefined()
  // O nome sem o "· Vila das Moedas" (o cadastro novo) vale igual, e cada um é de um nível só.
  expect(vilaTier(VILA_INTERMEDIARIO)).toBe('intermediario')
  expect(vilaNumber(VILA_AVANCADO[43]?.title ?? '')).toBe(44)
  const nomes = [...VILA_MISSOES, ...VILA_INTERMEDIARIO, ...VILA_AVANCADO].map((g) => g.title)
  expect(new Set(nomes).size).toBe(132)
  expect(vilaTier([{ title: 'Outra atividade' }])).toBeUndefined()
})

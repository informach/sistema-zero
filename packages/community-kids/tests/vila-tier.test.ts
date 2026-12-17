import { expect, test } from 'bun:test'
import { VILA_INTERMEDIARIO, VILA_MISSOES, vilaTitle } from '@sistemazero/core/activity-games/vila'
import { vilaNumber, vilaTier } from '../src/components/kids/explorador/vila-progress'

test('O mapa identifica o nível na primeira página e recusa um acervo misto ou antigo', () => {
  const basic = VILA_MISSOES.map((g) => ({ title: vilaTitle(g.title) }))
  const intermediate = VILA_INTERMEDIARIO.map((g) => ({
    title: vilaTitle(g.title, 'intermediario'),
  }))
  for (const [items, tier] of [
    [basic, 'basico'],
    [intermediate, 'intermediario'],
  ] as const) {
    expect(vilaTier(items.slice(0, 20))).toBe(tier)
    expect(vilaTier(items)).toBe(tier)
    expect(items.map((i) => vilaNumber(i.title))).toEqual(
      Array.from({ length: 44 }, (_, i) => i + 1),
    )
  }
  expect(vilaTier([])).toBeUndefined()
  expect(vilaTier([...basic.slice(0, 20), ...intermediate.slice(20)])).toBeUndefined()
  expect(vilaTier(VILA_INTERMEDIARIO)).toBeUndefined()
})

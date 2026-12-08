import { describe, expect, test } from 'bun:test'
import { ACTIVITY_LEVEL_MAX, ACTIVITY_LEVEL_MIN } from '@sistemazero/core/activity-library'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  ACTIVITY_LEVEL_COLORS,
  ActivityLevelBadge,
} from '../src/components/kids/activity-level-badge'

describe('nível da atividade na tela da criança', () => {
  test('cada nível admitido na ficha tem uma cor própria do tema', () => {
    expect(ACTIVITY_LEVEL_COLORS).toHaveLength(ACTIVITY_LEVEL_MAX - ACTIVITY_LEVEL_MIN + 1)
    expect(new Set(ACTIVITY_LEVEL_COLORS).size).toBe(ACTIVITY_LEVEL_COLORS.length)
    expect(ACTIVITY_LEVEL_COLORS.every((color) => color.includes('var(--'))).toBe(true)
  })

  test('mostra o número escrito e nunca a referência BNCC', () => {
    const one = renderToStaticMarkup(<ActivityLevelBadge levels={{ from: 2, to: 2 }} />)
    expect(one).toContain('Nível 2')
    expect(one).toContain('data-activity-level="2"')
    const range = renderToStaticMarkup(<ActivityLevelBadge levels={{ from: 0, to: 1 }} />)
    expect(range).toContain('Níveis 0 a 1')
    const advanced = renderToStaticMarkup(<ActivityLevelBadge levels={{ from: 10, to: 12 }} />)
    expect(advanced).toContain('Níveis 10 a 12')
    expect(advanced).toContain('background-color:var(--sz-kids-azul-profundo)')
    expect(/ano|Educação Infantil|BNCC/.test(range)).toBe(false)
  })
})

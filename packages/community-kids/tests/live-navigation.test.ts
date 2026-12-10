import { describe, expect, test } from 'bun:test'
import { safeStudyDestination } from '@sistemazero/member-shell/lib/study-access'
import {
  backToSection,
  MOBILE_NAV_ITEMS,
  NAV_ITEMS,
  visibleNavItems,
} from '../src/components/kids/nav'
import { isFocusRoutePath } from '../src/lib/focus-route'

describe('Oficinas navigation', () => {
  test('desktop follows Trilhas and mobile includes the game', () => {
    expect(NAV_ITEMS[NAV_ITEMS.findIndex((item) => item.href === '/trilhas') + 1]?.href).toBe(
      '/oficinas',
    )
    // Trilhas por faixa (U1): o Ranking entrou (some com o ranking desligado).
    expect(MOBILE_NAV_ITEMS).toHaveLength(7)
    expect(MOBILE_NAV_ITEMS.find((item) => item.href === '/arquipelago')?.mobileLabel).toBe('Jogo')
    expect(MOBILE_NAV_ITEMS.some((item) => item.href === '/oficinas')).toBe(false)
    expect(backToSection('/oficinas/aulas/a')).toMatchObject({ href: '/oficinas' })
  })
  test('the game appears on both menus only when the service allows it', () => {
    for (const items of [NAV_ITEMS, MOBILE_NAV_ITEMS]) {
      const off = visibleNavItems(items, { arquipelagoLiberado: false, rankingShown: true })
      const on = visibleNavItems(items, { arquipelagoLiberado: true, rankingShown: true })
      expect(off.some((item) => item.href === '/arquipelago')).toBe(false)
      expect(on.some((item) => item.href === '/arquipelago')).toBe(true)
    }
  })
  test('the Ranking leaves both menus when the ranking is off for the child', () => {
    for (const items of [NAV_ITEMS, MOBILE_NAV_ITEMS]) {
      const off = visibleNavItems(items, { arquipelagoLiberado: false, rankingShown: false })
      const on = visibleNavItems(items, { arquipelagoLiberado: false, rankingShown: true })
      expect(off.some((item) => item.href === '/ranking')).toBe(false)
      expect(on.some((item) => item.href === '/ranking')).toBe(true)
    }
  })
  test('only the classroom collapses the menu', () => {
    expect(isFocusRoutePath('/oficinas')).toBe(false)
    expect(isFocusRoutePath('/oficinas/aulas/a')).toBe(true)
  })
  test('student entry keeps a classroom destination without allowing parent traversal', () => {
    expect(safeStudyDestination('/oficinas/aulas/a')).toBe('/oficinas/aulas/a')
    expect(safeStudyDestination('/oficinas/../pais')).toBe('/')
  })
})

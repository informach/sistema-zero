import { describe, expect, test } from 'bun:test'
import { safeStudyDestination } from '@sistemazero/member-shell/lib/study-access'
import { backToSection, barraNavItems, platformNavItems } from '../src/components/kids/nav'
import { isFocusRoutePath } from '../src/lib/focus-route'

describe('Oficinas navigation', () => {
  test('no menu do lado vêm depois de Criar; no celular, dentro da Comunidade', () => {
    const itens = platformNavItems('inventor')
    const lugares = (de: typeof itens) => de.map((item) => item.href)
    expect(lugares(itens)).toEqual([
      '/',
      '/trilhas',
      '/criar',
      '/oficinas',
      '/comunidade',
      '/perfil',
    ])
    const barra = barraNavItems(itens)
    expect(lugares(barra)).toEqual(['/', '/trilhas', '/criar', '/comunidade', '/perfil'])
    const comunidade = barra.find((item) => item.href === '/comunidade')
    expect(comunidade?.children?.at(-1)?.href).toBe('/oficinas')
    // Sem Oficinas, a barra é o próprio menu.
    expect(lugares(barraNavItems(platformNavItems('construtor')))).toEqual(
      lugares(platformNavItems('construtor')),
    )
    expect(backToSection('/oficinas/aulas/a')).toMatchObject({ href: '/oficinas' })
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

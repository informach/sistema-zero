import { describe, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import {
  barraNavItems,
  isNavActive,
  menuPath,
  navMatch,
  openGroupFor,
  platformNavItems,
} from '../src/components/kids/nav'

describe('menu da plataforma por idade pessoal', () => {
  test('Faísca tem cinco entradas diretas, com o Mural', () => {
    const items = platformNavItems('faisca')
    expect(items.map((item) => item.label)).toEqual([
      'Início',
      'Aprender',
      'Criar',
      'Mural',
      'Meu espaço',
    ])
    expect(items.every((item) => !item.children)).toBe(true)
  })
  test('Faísca e Explorador vão direto ao Mural', () => {
    for (const band of ['faisca', 'explorador'] as const) {
      const item = platformNavItems(band).find((item) => item.label === 'Mural')
      expect(item?.href).toBe('/mural-dos-criadores')
      expect(item?.children).toBeUndefined()
    }
  })
  test('Oficinas aparece no menu principal a partir de Inventor', () => {
    for (const band of AGE_BANDS) {
      expect(platformNavItems(band).some((item) => item.href === '/oficinas')).toBe(
        ['inventor', 'arquiteto', 'visionario', 'realizador'].includes(band),
      )
    }
  })
  test('a apresentação desconhecida conserva os destinos básicos', () => {
    expect(platformNavItems(null).map((item) => item.href)).toEqual([
      '/',
      '/trilhas',
      '/criar',
      '/perfil',
    ])
  })
  test('ranking não disputa o menu principal em nenhuma faixa', () => {
    for (const band of AGE_BANDS)
      expect(platformNavItems(band).some((item) => item.href === '/ranking')).toBe(false)
  })
})

test('o Mural direto conserva a restrição comercial', () => {
  for (const band of ['faisca', 'explorador'] as const)
    expect(
      platformNavItems(band, { hideCreators: true }).some(
        (item) => item.href === '/mural-dos-criadores',
      ),
    ).toBe(false)
})

test('a barra e a lateral destacam uma única seção nas páginas internas', () => {
  for (const band of AGE_BANDS) {
    const itens = platformNavItems(band)
    const direto = band === 'faisca' || band === 'explorador'
    for (const menu of [itens, barraNavItems(itens)]) {
      const ativos = (path: string) =>
        menu
          .filter((item) => isNavActive(menuPath(path, band), item.href, navMatch(item)))
          .map((item) => item.href)
      for (const tool of ['estudio', 'pinta', 'pensa', 'molda', 'sonora', 'meu-computador'])
        expect(ativos(`/${tool}`)).toEqual(['/criar'])
      for (const route of ['/ranking', '/certificados', '/perfil/diario', '/meu-avatar', '/quarto'])
        expect(ativos(route)).toEqual(['/perfil'])
      expect(ativos('/clube-dos-criadores')).toEqual([
        direto ? '/mural-dos-criadores' : '/comunidade',
      ])
      expect(ativos('/recados')).toEqual([])
      expect(ativos('/rankingx')).toEqual([])
    }
    expect(openGroupFor(menuPath('/certificados', band))).toBe('/perfil')
    if (!direto) expect(menuPath('/pinta', band)).toBe('/pinta')
  }
})

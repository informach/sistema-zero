import { describe, expect, mock, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'

/**
 * Lote K (K2): o menu muda com a sessão. Em casa, o de sempre (com Atividades, K7); no tablet da
 * escola, o reduzido: sem Criar livre, Oficinas, Arquipélago, Comunidade nem Meu espaço, com Recados
 * e Sair. Compara textos e booleanos (nunca o elemento num `expect` que falha).
 */
let pathname = '/escola'
mock.module('next/navigation', () => ({
  usePathname: () => pathname,
  useRouter: () => ({ refresh() {}, push() {}, replace() {}, prefetch() {} }),
}))

const nav = await import('../src/components/kids/nav')
const { SchoolTabletFrame } = await import('../src/components/escola/school-tablet-frame')

const hrefs = (items: { href: string }[]) => items.map((item) => item.href)

describe('o menu de cada sessão (K2)', () => {
  test('no tablet da escola: só o que a escola oferece, com Recados e Sair', () => {
    const { items, footer } = nav.navItemsForSession('school')
    expect(hrefs(items)).toEqual(['/escola', '/escola/atividades', '/escola/mural'])
    expect(hrefs(footer)).toEqual(['/escola/recados', '/escola/sair'])
    const all = hrefs([...items, ...footer])
    for (const fora of [
      '/criar',
      '/oficinas',
      '/arquipelago',
      '/comunidade',
      '/perfil',
      '/estudio',
    ])
      expect(all.some((href) => href === fora || href.startsWith(`${fora}/`))).toBe(false)
    expect(items.map((item) => item.label)).toEqual(['Início', 'Atividades', 'Mural da escola'])
    expect(footer.map((item) => item.label)).toEqual(['Recados', 'Sair'])
  })

  test('U3: o Ranking da turma entra no menu do tablet só quando a escola ligou e o aluno aparece', () => {
    const { items } = nav.navItemsForSession('school', { rankingShown: true })
    expect(hrefs(items)).toEqual([
      '/escola',
      '/escola/atividades',
      '/escola/mural',
      '/escola/ranking',
    ])
    expect(items.at(-1)?.label).toBe('Ranking da turma')
    expect(nav.schoolTabletNavActive('/escola/ranking', '/escola/ranking')).toBe(true)
    expect(hrefs(nav.navItemsForSession('school', { rankingShown: false }).items)).not.toContain(
      '/escola/ranking',
    )
  })

  test('em casa: Aprender reúne trilhas e atividades; o tablet conserva seu menu próprio', () => {
    const { items, footer } = nav.navItemsForSession('student')
    expect(items).toBe(nav.NAV_ITEMS)
    expect(hrefs(items).slice(0, 3)).toEqual(['/', '/trilhas', '/oficinas'])
    expect(items.find((item) => item.href === '/trilhas')?.label).toBe('Aprender')
    expect(hrefs(items)).not.toContain('/atividades')
    expect(hrefs(items)).toContain('/criar')
    expect(hrefs(items)).toContain('/arquipelago')
    expect(hrefs(footer)).toEqual(['/como-fazer'])
    // No celular, Atividades fica fora da barra de baixo (a barra continua com as mesmas partes).
    expect(hrefs(nav.MOBILE_NAV_ITEMS)).not.toContain('/atividades')
    expect(nav.backToSection('/atividades')).toEqual({
      href: '/trilhas',
      label: 'Voltar para Aprender',
    })
  })

  test('o item aceso no tablet: o Início só no endereço exato; a aula acende Atividades', () => {
    expect(nav.schoolTabletNavActive('/escola', '/escola')).toBe(true)
    expect(nav.schoolTabletNavActive('/escola/recados', '/escola')).toBe(false)
    expect(nav.schoolTabletNavActive('/escola/atividades/x', '/escola/atividades')).toBe(true)
    expect(nav.schoolTabletNavActive('/escola/aula/x', '/escola/atividades')).toBe(true)
    expect(nav.schoolTabletNavActive('/escola/muralx', '/escola/mural')).toBe(false)
  })
})

describe('a moldura do tablet (K2)', () => {
  test('o menu reduzido, a escola, o aluno e os números em texto', () => {
    pathname = '/escola/atividades'
    render(
      <SchoolTabletFrame
        nickname="Raio Azul"
        className="5º ano B"
        institutionName="Escola Ipê Amarelo"
        counts={{ activities: 2, unread: 1 }}
      >
        <p>conteúdo</p>
      </SchoolTabletFrame>,
    )
    const menu = within(screen.getByRole('navigation', { name: 'Menu' }))
    expect(menu.getAllByRole('link').map((a) => a.textContent)).toEqual([
      'Início',
      'Atividades2 atividades para fazer',
      'Mural da escola',
    ])
    expect(menu.getByRole('link', { name: /Atividades/ }).getAttribute('aria-current')).toBe('page')
    const rodape = within(screen.getByRole('navigation', { name: 'Recados e saída' }))
    expect(rodape.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/escola/recados',
      '/escola/sair',
    ])
    expect(rodape.getByRole('link', { name: /Recados/ }).textContent).toBe('Recados1 recados novos')
    expect(screen.queryAllByText('Tablet da escola').length > 0).toBe(true)
    expect(screen.queryAllByText('Escola Ipê Amarelo').length > 0).toBe(true)
    expect(screen.queryAllByText('5º ano B').length > 0).toBe(true)
    // Nada de Criar, Oficinas, Arquipélago ou Comunidade em nenhum menu da tela.
    for (const label of ['Criar', 'Oficinas', 'Arquipélago', 'Comunidade', 'Meu espaço'])
      expect(screen.queryAllByRole('link', { name: label }).length).toBe(0)
  })
})

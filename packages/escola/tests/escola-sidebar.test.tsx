import { describe, expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import { EscolaSidebarView } from '../src/components/escola-sidebar-view'

const UNIT = { name: 'Escola Ipê Amarelo', unitName: 'Unidade Centro' }

function menuOf(container: HTMLElement) {
  const nav = within(container).getByRole('navigation', { name: 'Menu do Escola' })
  return within(nav)
    .getAllByRole('link')
    .map((link) => ({ name: link.textContent, href: link.getAttribute('href') }))
}

/**
 * A casca do Escola (A1): o menu escuro do canvas muda com a função da sessão. A gestão vê o grupo
 * UNIDADE; o professor só as quatro áreas dele. As comparações são de texto e booleanos (nunca o
 * elemento do DOM inteiro num `expect` que pode falhar).
 */
describe('menu lateral do Escola', () => {
  test('a gestão vê as áreas da unidade, o grupo UNIDADE, a Ajuda e o cartão da pessoa', () => {
    const { container } = render(
      <EscolaSidebarView staffRole="gestao" pathname="/unidade" personName="Renata" unit={UNIT} />,
    )
    expect(menuOf(container)).toEqual([
      { name: 'Visão da unidade', href: '/unidade' },
      { name: 'Turmas', href: '/turmas' },
      { name: 'Alunos e famílias', href: '/alunos' },
      { name: 'Atividades', href: '/atividades' },
      { name: 'Oficinas', href: '/oficinas' },
      { name: 'Jornada', href: '/jornada' },
      { name: 'Formação', href: '/formacao' },
      { name: 'Equipe', href: '/equipe' },
      { name: 'Tablets e crachás', href: '/tablets' },
      { name: 'Contrato e vagas', href: '/contrato' },
      { name: 'Relatórios', href: '/relatorios' },
    ])
    // O grupo da unidade tem nome e é a lista das quatro áreas.
    const unitGroup = screen.getByRole('list', { name: 'Unidade' })
    expect(
      within(unitGroup)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Equipe', 'Tablets e crachás', 'Contrato e vagas', 'Relatórios'])
    // A área aberta é marcada para o leitor de tela, e só ela.
    const current = container.querySelectorAll('[aria-current="page"]')
    expect(current.length).toBe(1)
    expect(current[0]?.textContent).toBe('Visão da unidade')
    // Ajuda no pé, a escola, a pessoa e a função.
    const help = screen.getByRole('navigation', { name: 'Ajuda' })
    expect(within(help).getByRole('link').getAttribute('href')).toBe('/ajuda')
    expect(container.textContent?.includes('Escola Ipê Amarelo')).toBe(true)
    expect(container.textContent?.includes('Unidade Centro')).toBe(true)
    expect(container.textContent?.includes('Renata')).toBe(true)
    expect(container.textContent?.includes('Gestão')).toBe(true)
    expect(screen.getByRole('button', { name: 'Sair' }).getAttribute('type')).toBe('button')
    expect(screen.getByRole('img', { name: 'Sistema Zero Escola' }).getAttribute('src')).toBe(
      '/marca/sistema-zero-escola-horizontal-fundo-escuro.svg',
    )
  })

  test('o professor vê só Turmas, Atividades, Oficinas, Jornada e Formação, sem o grupo UNIDADE', () => {
    const { container } = render(
      <EscolaSidebarView
        staffRole="professor"
        pathname="/turmas/5a"
        personName="Paula"
        unit={UNIT}
      />,
    )
    expect(menuOf(container)).toEqual([
      { name: 'Turmas', href: '/turmas' },
      { name: 'Atividades', href: '/atividades' },
      { name: 'Oficinas', href: '/oficinas' },
      { name: 'Jornada', href: '/jornada' },
      { name: 'Formação', href: '/formacao' },
    ])
    expect(screen.queryByRole('list', { name: 'Unidade' }) === null).toBe(true)
    expect(container.textContent?.includes('Contrato e vagas')).toBe(false)
    expect(container.textContent?.includes('Visão da unidade')).toBe(false)
    const current = container.querySelectorAll('[aria-current="page"]')
    expect(current.length).toBe(1)
    expect(current[0]?.textContent).toBe('Turmas')
    expect(container.textContent?.includes('Professor')).toBe(true)
  })

  test('a coordenação não vê a equipe nem o contrato', () => {
    const { container } = render(
      <EscolaSidebarView staffRole="coordenacao" pathname="/" personName="Carla" unit={UNIT} />,
    )
    const names = menuOf(container).map((item) => item.name)
    expect(names.includes('Equipe')).toBe(false)
    expect(names.includes('Contrato e vagas')).toBe(false)
    expect(names.includes('Tablets e crachás')).toBe(true)
    expect(names.includes('Relatórios')).toBe(true)
    expect(container.querySelectorAll('[aria-current="page"]').length).toBe(0)
  })

  test('sem a unidade (serviço fora do ar) e sem nome, o menu segue inteiro', () => {
    const { container } = render(
      <EscolaSidebarView staffRole="gestao" pathname="/ajuda" personName="  " unit={null} />,
    )
    expect(menuOf(container).length).toBe(11)
    expect(container.textContent?.includes('Escola Ipê Amarelo')).toBe(false)
    expect(container.textContent?.includes('Sua conta')).toBe(true)
    const help = screen.getByRole('navigation', { name: 'Ajuda' })
    expect(within(help).getByRole('link').getAttribute('aria-current')).toBe('page')
  })
})

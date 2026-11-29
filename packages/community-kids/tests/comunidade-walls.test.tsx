import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { CommunityHeroBlock } from '../src/components/kids/community-hero'

// Famílias e Escolas, lote 17 (contrato `docs/familias-e-escolas/contratos/lote-17-mural.md`,
// seção 8): o herói da Comunidade. Como hoje, o do Mural dos Criadores; para quem não lê o Mural
// pelo degrau da conta, o do mural da instituição; sem mural nenhum, nada.

afterEach(() => cleanup())

const SCHOOL = '0b6f2c1e-8d4a-4c3b-9a71-2f5e8d9c1a00'

describe('o herói da Comunidade', () => {
  test('o do Mural dos Criadores, como hoje', () => {
    render(<CommunityHeroBlock hero={{ kind: 'creators' }} />)
    expect(screen.getByText('Mural dos Criadores')).toBeTruthy()
    expect(screen.getByText('Jogue as criações da turma')).toBeTruthy()
    const link = screen.getByRole('link', { name: 'Abrir o Mural' })
    expect(link.getAttribute('href')).toBe('/mural-dos-criadores')
  })

  test('o do mural da instituição: o rótulo do menu e "Abrir o mural"', () => {
    render(
      <CommunityHeroBlock
        hero={{ kind: 'institution', label: 'Mural da escola', href: `/murais/${SCHOOL}` }}
      />,
    )
    expect(screen.getByText('Mural da escola')).toBeTruthy()
    expect(screen.getByText('Jogue as criações da turma')).toBeTruthy()
    expect(
      screen.getByText('Conte o que você descobriu e ajude quem criou com um comentário.'),
    ).toBeTruthy()
    const link = screen.getByRole('link', { name: 'Abrir o mural' })
    expect(link.getAttribute('href')).toBe(`/murais/${SCHOOL}`)
    expect(screen.queryByText('Mural dos Criadores')).toBeNull()
  })

  test('sem mural nenhum, o herói some', () => {
    const { container } = render(<CommunityHeroBlock hero={{ kind: 'none' }} />)
    expect(container.innerHTML).toBe('')
  })
})

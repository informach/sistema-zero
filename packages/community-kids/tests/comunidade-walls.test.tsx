import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { CommunityHeroBlock } from '../src/components/kids/community-hero'

// O herói da Comunidade é o do Mural dos Criadores. Para quem não lê o Mural pelo degrau da conta,
// a página não o monta (`creatorsNotInPlan`, em `tests/kids-nav-walls.test.ts`).

afterEach(() => cleanup())

describe('o herói da Comunidade', () => {
  test('o do Mural dos Criadores', () => {
    render(<CommunityHeroBlock />)
    expect(screen.getByText('Mural dos Criadores')).toBeTruthy()
    expect(screen.getByText('Jogue as criações da turma')).toBeTruthy()
    expect(
      screen.getByText('Conte o que você descobriu e ajude quem criou com um comentário.'),
    ).toBeTruthy()
    const link = screen.getByRole('link', { name: 'Abrir o Mural' })
    expect(link.getAttribute('href')).toBe('/mural-dos-criadores')
  })
})

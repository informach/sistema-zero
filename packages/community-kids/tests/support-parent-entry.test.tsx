import { afterEach, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { SupportProfileSelector } from '../src/components/kids/support-profile-selector'

afterEach(cleanup)

// A área dos pais saiu do Kids (proposta Família #32, fase 1): o suporte confere só os perfis
// das crianças aqui; o que é do responsável se confere no Sistema Zero Família.
for (const mode of ['readonly', 'write'] as const)
  test(`suporte (${mode}) não oferece mais a área dos pais do Kids`, () => {
    render(
      <SupportProfileSelector
        profiles={[]}
        actorName="Equipe"
        familyName="Responsável"
        mode={mode}
      />,
    )
    expect(screen.queryByRole('link', { name: /Área dos pais/ }) === null).toBe(true)
    expect(screen.queryByText(/Desative a edição/) === null).toBe(true)
    expect(screen.getByText('Esta família ainda não tem perfis de criança.')).toBeTruthy()
  })

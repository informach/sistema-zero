import { describe, expect, it } from 'bun:test'
import { render, screen } from '@testing-library/react'

const { SupportProfileSelector } = await import('../src/components/kids/support-profile-selector')

describe('seletor do suporte: área das crianças no modelo novo', () => {
  it('a criança com a ajuda do suporte ligada abre; a sem autorização fica desligada', () => {
    render(
      <SupportProfileSelector
        profiles={[]}
        familyChildren={[
          { id: '33333333-3333-4333-8333-333333333333', name: 'Bia', supportAllowed: true },
          { id: '44444444-4444-4444-8444-444444444444', name: 'Caio', supportAllowed: false },
        ]}
        actorName="Ana"
        familyName="Paula"
        mode="readonly"
      />,
    )
    expect(screen.getByRole('heading', { name: 'Área das crianças' })).toBeTruthy()
    const bia = screen.getByRole('button', { name: /Bia/ }) as HTMLButtonElement
    const caio = screen.getByRole('button', { name: /Caio/ }) as HTMLButtonElement
    expect(bia.disabled).toBe(false)
    expect(caio.disabled).toBe(true)
    expect(screen.getByText('A família ainda não ligou a ajuda do suporte.')).toBeTruthy()
    expect(screen.queryByText('Esta família ainda não tem perfis de criança.')).toBeNull()
  })
})

import { describe, expect, it, mock } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { GuideBalloon, GuideWelcomeDialog } from '../src/components/kids/guide-ui'
import { childWelcomeSteps } from '../src/lib/guide'

/**
 * O formulário do perfil da criança (`ProfileForm`) mudou com a área dos pais para o Família
 * (`packages/familia/tests/profile-form.test.tsx`).
 */

describe('GuideWelcomeDialog — conteúdo infantil integrado ao modal real', () => {
  it('quem já fez aulas e só não tem avatar não recebe instrução de primeira aula', () => {
    const onClose = mock(() => {})
    render(
      <GuideWelcomeDialog
        open
        onClose={onClose}
        title="Oi, Ana! Eu sou o Zappy! 👋"
        description="Vem ver como tudo funciona por aqui:"
        steps={childWelcomeSteps({
          hasAvatar: false,
          hasCourseActivity: true,
          startAvailable: true,
        })}
      />,
    )

    expect(screen.getByText(/Monte o seu avatar/)).toBeTruthy()
    expect(screen.queryByText(/primeira aula/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Vamos lá/ }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('nome longo continua inteiro e o título pode quebrar dentro do modal', () => {
    const longName = 'A'.repeat(60)
    render(
      <GuideWelcomeDialog
        open
        onClose={() => {}}
        title={`Oi, ${longName}! Eu sou o Zappy! 👋`}
        description="Vem ver como tudo funciona por aqui:"
        steps={childWelcomeSteps({
          hasAvatar: false,
          hasCourseActivity: true,
          startAvailable: false,
        })}
      />,
    )

    const heading = screen.getByRole('heading', { name: new RegExp(longName) })
    expect(heading.className).toContain('break-words')
  })
})

describe('balões do guia — layout', () => {
  it('o balão de alvo estreito fica preso à viewport no mobile', () => {
    render(<GuideBalloon mobileFloating>Instrução responsiva</GuideBalloon>)
    const balloon = screen.getByRole('status')
    expect(balloon.className).toContain('max-sm:fixed')
    expect(balloon.className).toContain('max-sm:inset-x-4')
  })
})

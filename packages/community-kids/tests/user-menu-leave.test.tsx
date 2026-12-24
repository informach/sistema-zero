import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { UserMenu } from '../src/components/kids/user-menu'
import type { SessionUserWithAvatar } from '../src/lib/types'

/**
 * O "Esquecer este aparelho?" vai ao `<body>` por portal (10/10/2026). Montado dentro do menu, o
 * diálogo herdava o empilhamento da barra lateral (ou da de cima) e ficava POR BAIXO do rodapé
 * fixo da aula: a criança via os botões da aula por cima da pergunta.
 */

const aluno: SessionUserWithAvatar = {
  id: '11111111-1111-4111-8111-111111111111',
  email: '',
  firstName: '',
  lastName: '',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
  activeProfile: { accountId: '22222222-2222-4222-8222-222222222222', name: 'André' },
  kids: {
    kind: 'student',
    sessionId: 'sessao-1',
  } as SessionUserWithAvatar['kids'],
}

afterEach(() => {
  cleanup()
  delete document.documentElement.dataset.szFaixaPlataforma
})

describe('sair deste aparelho', () => {
  test('o diálogo nasce no <body>, fora do contexto de empilhamento do menu', () => {
    const { container } = render(
      // A barra do menu cria um contexto de empilhamento (como a lateral e a de cima).
      <div style={{ position: 'relative', zIndex: 1, transform: 'translateZ(0)' }}>
        <UserMenu user={aluno} />
      </div>,
    )
    expect(document.body.querySelector('[role="dialog"]')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Conta' }))
    fireEvent.click(screen.getByRole('button', { name: 'Esquecer este aparelho' }))
    const dialog = screen.getByRole('dialog', { name: 'Esquecer este aparelho?' })
    expect(container.contains(dialog)).toBe(false)
    const overlay = dialog.closest('.sz-overlay')
    expect(overlay?.parentElement).toBe(document.body)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar aqui' }))
    expect(screen.queryByRole('dialog', { name: 'Esquecer este aparelho?' })).toBeNull()
  })

  // O menu mora fora do `PlatformSupports` (layout do app): a faixa só chega pela raiz da página.
  test('no Explorador, o menu é o da faixa mesmo sem o provedor em volta', () => {
    document.documentElement.dataset.szFaixaPlataforma = 'explorador'
    render(<UserMenu user={aluno} />)
    fireEvent.click(screen.getByRole('button', { name: 'Conta' }))
    fireEvent.click(screen.getByRole('button', { name: 'Esquecer este aparelho' }))
    // A janela da faixa: "Continuar aqui" é o botão da casa.
    const ficar = screen.getByRole('button', { name: 'Continuar aqui' })
    expect(ficar.classList.contains('fx-botao')).toBe(true)
  })
})

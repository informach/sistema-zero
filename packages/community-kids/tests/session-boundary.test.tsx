import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { PerfilMudou } from '../src/components/kids/moldura/janelas-da-sessao'
import { SessionBoundary } from '../src/components/kids/session-boundary'

const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

test('voltar a uma página guardada no histórico confere a sessão imediatamente', async () => {
  let changed = false
  const check = mock(async () => Response.json({ sessionId: changed ? 'new-session' : null }))
  globalThis.fetch = Object.assign(check, { preconnect: originalFetch.preconnect })
  await act(async () => {
    render(<SessionBoundary />)
  })
  changed = true
  fireEvent(window, new Event('pageshow'))
  await waitFor(() => expect(Boolean(screen.queryByRole('dialog'))).toBe(true))
  expect(check.mock.calls.length).toBeGreaterThan(0)
})

test('falha temporária da conferência não anuncia encerramento da sessão', async () => {
  globalThis.fetch = Object.assign(
    mock(async () => Response.json({}, { status: 503 })),
    {
      preconnect: originalFetch.preconnect,
    },
  )
  await act(async () => {
    render(<SessionBoundary />)
    window.dispatchEvent(new Event('focus'))
  })
  expect(Boolean(screen.queryByRole('dialog'))).toBe(false)
})

test('a troca em outra aba diz o que aconteceu e só tem o caminho de volta', async () => {
  const assign = spyOn(window.location, 'assign').mockImplementation(() => {})
  globalThis.fetch = Object.assign(
    mock(async () => Response.json({ sessionId: 'outra-sessao' })),
    { preconnect: originalFetch.preconnect },
  )
  try {
    await act(async () => {
      render(<SessionBoundary />)
    })
    const dialog = await screen.findByRole('dialog', { name: 'O perfil mudou em outra aba' })
    expect(within(dialog).queryByRole('button', { name: 'Fechar' }) === null).toBe(true)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Continuar com meu perfil' }))
    await waitFor(() => expect(assign).toHaveBeenCalledWith('/perfis'))
  } finally {
    assign.mockRestore()
  }
})

test('quando só passou do tempo, pede para entrar de novo; se outra pessoa entrar, isso vale mais', async () => {
  globalThis.fetch = Object.assign(
    mock(async () => Response.json({}, { status: 503 })),
    { preconnect: originalFetch.preconnect },
  )
  await act(async () => {
    render(<SessionBoundary />)
  })
  const avisar = (motivo: 'entrar' | 'mudou') =>
    act(() => {
      window.dispatchEvent(new CustomEvent('sz:session-changed', { detail: { motivo } }))
    })
  avisar('entrar')
  expect(screen.getByRole('dialog', { name: 'Entre de novo para continuar' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Entrar' })).toBeTruthy()
  avisar('mudou')
  avisar('entrar')
  expect(screen.getByRole('dialog', { name: 'O perfil mudou em outra aba' })).toBeTruthy()
})

test('até o Explorador, cada rosto volta à entrada com a criança escolhida', async () => {
  const id = (n: number) => `${n}1111111-1111-4111-8111-111111111111`
  globalThis.fetch = Object.assign(
    mock(async () =>
      Response.json({
        profiles: [
          { id: id(1), name: 'Bia', available: true, expiresAt: null, revoked: false },
          { id: id(2), name: 'Davi', available: true, expiresAt: null, revoked: false },
          { id: id(3), name: 'Leo', available: false, expiresAt: null, revoked: false },
        ],
      }),
    ),
    { preconnect: originalFetch.preconnect },
  )
  document.documentElement.dataset.band = 'explorador'
  try {
    render(<PerfilMudou />)
    expect((await screen.findByRole('link', { name: /Davi/ })).getAttribute('href')).toBe(
      `/login/aluno?perfil=${id(2)}`,
    )
    expect(screen.getByRole('dialog', { name: 'Outra pessoa entrou aqui' })).toBeTruthy()
    // Quem precisa de código novo não é uma troca rápida.
    expect(screen.queryByText('Leo') === null).toBe(true)
  } finally {
    delete document.documentElement.dataset.band
  }
})

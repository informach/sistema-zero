import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { KidsHandoffButton } from '../src/components/familia/parents/kids-handoff-button'
import { FAMILY_LOCK_STORAGE_KEY, onFamilyLock } from '../src/lib/family-lock'

/**
 * "Abrir o Kids de <nome>" (proposta Família, 1.7): o botão confirma antes, pede a entrega ao
 * servidor, avisa as outras abas e só então vai ao Kids. Uma recusa fica na tela, sem sair daqui.
 */
const originalFetch = globalThis.fetch
const originalAssign = window.location.assign
const child = '44444444-aaaa-4444-8444-444444444444'
let assigned: string[] = []
let posted: { path: string; body: Record<string, unknown> }[] = []

function install(response: () => Response) {
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      posted.push({
        path: String(input),
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : {},
      })
      return response()
    }),
    { preconnect: originalFetch.preconnect },
  )
}

beforeEach(() => {
  assigned = []
  posted = []
  localStorage.removeItem(FAMILY_LOCK_STORAGE_KEY)
  window.location.assign = ((url: string | URL) => {
    assigned.push(String(url))
  }) as typeof window.location.assign
})
afterEach(() => {
  globalThis.fetch = originalFetch
  window.location.assign = originalAssign
})

describe('entregar o aparelho pelo botão', () => {
  test('confirma, pede a entrega com a criança e a aula, fecha as outras abas e abre o Kids', async () => {
    const kidsUrl = `https://kids.sistemazero.test/login/aluno?perfil=${child}`
    install(() => Response.json({ ok: true, kidsUrl }))
    render(<KidsHandoffButton profileId={child} childName="Theo" next="/cursos/farol" />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir o Kids de Theo' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Entregar este aparelho para Theo?')).toBeTruthy()
    expect(posted).toHaveLength(0)
    expect(within(dialog).getByRole('link').getAttribute('href')).toContain('#tempo-e-aparelhos')
    expect(
      within(dialog)
        .getByRole('button', { name: 'Entregar e abrir o Kids de Theo' })
        .hasAttribute('disabled'),
    ).toBe(true)
    fireEvent.click(within(dialog).getByRole('checkbox'))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Entregar e abrir o Kids de Theo' }))
    await waitFor(() => expect(assigned).toEqual([kidsUrl]))
    expect(posted).toEqual([
      {
        path: '/api/familia/entregar-aparelho',
        body: { profileId: child, next: '/cursos/farol' },
      },
    ])
    expect(localStorage.getItem(FAMILY_LOCK_STORAGE_KEY)).toBeTruthy()
  })

  test('Agora não, não pede nada ao servidor', async () => {
    install(() => Response.json({ ok: true, kidsUrl: 'https://kids.test/login/aluno' }))
    render(<KidsHandoffButton />)
    fireEvent.click(screen.getByRole('button', { name: 'Ir para a área da criança' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Agora não' }))
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
    expect(posted).toHaveLength(0)
    expect(assigned).toHaveLength(0)
  })

  test('recusa do servidor: a frase fica na tela, sem aviso às abas e sem sair', async () => {
    install(() => Response.json({ error: { code: 'SESSION_REVOKE_FAILED' } }, { status: 503 }))
    render(<KidsHandoffButton profileId={child} childName="Theo" />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir o Kids de Theo' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('link').getAttribute('href')).toContain('#tempo-e-aparelhos')
    expect(
      within(dialog)
        .getByRole('button', { name: 'Entregar e abrir o Kids de Theo' })
        .hasAttribute('disabled'),
    ).toBe(true)
    fireEvent.click(within(dialog).getByRole('checkbox'))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Entregar e abrir o Kids de Theo' }))
    const alert = await within(dialog).findByRole('alert')
    expect(alert.textContent).toBe(
      'Não foi possível fechar a sua área neste aparelho. Tente novamente.',
    )
    expect(assigned).toHaveLength(0)
    expect(localStorage.getItem(FAMILY_LOCK_STORAGE_KEY)).toBeNull()
  })
})

describe('o aviso às outras abas', () => {
  test('a marca no armazenamento, vinda de outra aba, chama quem escuta', () => {
    const listener = mock(() => {})
    const stop = onFamilyLock(listener)
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'outra-chave', newValue: String(Date.now()) }),
    )
    expect(listener).not.toHaveBeenCalled()
    window.dispatchEvent(
      new StorageEvent('storage', { key: FAMILY_LOCK_STORAGE_KEY, newValue: String(Date.now()) }),
    )
    expect(listener).toHaveBeenCalledTimes(1)
    stop()
    window.dispatchEvent(
      new StorageEvent('storage', { key: FAMILY_LOCK_STORAGE_KEY, newValue: String(Date.now()) }),
    )
    expect(listener).toHaveBeenCalledTimes(1)
  })
})

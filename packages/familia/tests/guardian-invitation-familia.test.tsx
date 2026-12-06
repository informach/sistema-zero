import { afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { GuardianInvitationAcceptCard } from '../src/app/(app)/minha-familia/responsaveis/convite/guardian-invitation-accept-card'
import { GuardianInvitationEntry } from '../src/app/(auth)/convite/responsavel/guardian-invitation-entry'
import { GUARDIAN_INVITATION_ACCEPT, loginHref, signupHref } from '../src/lib/login-next'

/**
 * O convite de outro responsável no Família (proposta Família #32): o link abre a entrada deste
 * app, que guarda o segredo só na aba; a pessoa entra ou cria a conta e confere a criança e as
 * permissões antes de aceitar.
 */
const TOKEN = 'a'.repeat(43)
const profileId = '11111111-aaaa-4111-8111-111111111111'
const happy = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
const originalHref = window.location.href
const originalFetch = globalThis.fetch
const posts: { path: string; body: unknown }[] = []

afterEach(() => {
  happy?.setURL(originalHref)
  globalThis.fetch = originalFetch
  window.sessionStorage.clear()
  posts.length = 0
})

function install(routes: Record<string, () => Response>) {
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      posts.push({ path, body: init?.body ? JSON.parse(String(init.body)) : null })
      const route = Object.entries(routes).find(([prefix]) => path.startsWith(prefix))
      return route ? route[1]() : Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
    }),
    { preconnect: originalFetch.preconnect },
  )
}

describe('a entrada do link', () => {
  test('guarda o convite na aba, tira da barra e oferece entrar ou criar a conta', async () => {
    happy?.setURL(`https://familia.test/convite/responsavel#token=${TOKEN}`)
    render(<GuardianInvitationEntry />)
    const enter = await screen.findByRole('link', { name: 'Continuar com a minha conta' })
    expect(enter.getAttribute('href')).toBe(loginHref(GUARDIAN_INVITATION_ACCEPT))
    expect(screen.getByRole('link', { name: 'Criar a minha conta' }).getAttribute('href')).toBe(
      signupHref(GUARDIAN_INVITATION_ACCEPT),
    )
    expect(window.location.hash).toBe('')
    expect(window.sessionStorage.length).toBe(1)
  })

  test('sem convite no link nem na aba, pede o link de novo', async () => {
    happy?.setURL('https://familia.test/convite/responsavel')
    render(<GuardianInvitationEntry />)
    expect(await screen.findByText('Não encontramos um convite válido nesta aba.')).toBeTruthy()
  })
})

describe('o aceite', () => {
  test('mostra a criança e as permissões e só aceita depois da confirmação', async () => {
    happy?.setURL(`https://familia.test/convite/responsavel#token=${TOKEN}`)
    const entry = render(<GuardianInvitationEntry />)
    await screen.findByRole('link', { name: 'Continuar com a minha conta' })
    entry.unmount()
    install({
      '/api/familia/guardian-invitations/preview': () =>
        Response.json({
          state: 'pending',
          invitationId: '22222222-aaaa-4222-8222-222222222222',
          profileId,
          profileLabel: 'Bia',
          inviterLabel: 'Ana',
          permissions: ['read_progress'],
          expiresAt: '2099-12-12T12:00:00.000Z',
        }),
      '/api/familia/guardian-invitations/accept': () =>
        Response.json({ profileId, authorizationVersion: 2 }),
    })
    render(<GuardianInvitationAcceptCard />)
    expect(await screen.findByText('Bia')).toBeTruthy()
    expect(posts[0]).toEqual({
      path: '/api/familia/guardian-invitations/preview',
      body: { token: TOKEN },
    })
    const accept = screen.getByRole('button', { name: 'Aceitar convite' }) as HTMLButtonElement
    expect(accept.disabled).toBe(true)
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(accept)
    expect(await screen.findByText('Seu vínculo está confirmado')).toBeTruthy()
    expect(posts.at(-1)?.path).toBe('/api/familia/guardian-invitations/accept')
    expect(screen.getByRole('link', { name: 'Ver meu acesso' }).getAttribute('href')).toBe(
      `/minha-familia/responsaveis?perfil=${profileId}`,
    )
    await waitFor(() => expect(window.sessionStorage.length).toBe(0))
  })
})

import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { LegacyParentProfileView } from '@sistemazero/core/family-identity/parent-directory'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import { ParentShell } from '../src/app/pais/_components/parent-shell'

const originalFetch = globalThis.fetch
const ANA = '11111111-1111-4111-8111-111111111111'
const BIA = '22222222-2222-4222-8222-222222222222'

function profile(id: string, name: string, sortOrder: number): LegacyParentProfileView {
  return {
    id,
    name,
    admissionState: 'ready',
    publicNickname: name,
    identityConfirmed: true,
    avatarUrl: null,
    whatsapp: null,
    birthDate: null,
    publicProfileEnabled: false,
    voiceInputEnabled: false,
    sortOrder,
  }
}

function install(avatars: Record<string, string | null> | null) {
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL) => {
      const path = String(input)
      if (path.startsWith('/api/parents/learners?'))
        return Response.json({
          profiles: [profile(ANA, 'Ana', 0), profile(BIA, 'Bia', 1)].map((profile) => ({
            kind: 'legacy_profile',
            profile,
          })),
          nextCursor: null,
        })
      if (path === '/api/parents/avatares')
        return avatars ? Response.json({ avatars }) : Response.json({}, { status: 503 })
      return Response.json({}, { status: 503 })
    }),
    { preconnect: originalFetch.preconnect },
  )
}
afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('os filhos no menu da área dos pais', () => {
  // Retorno da Helena de 21/11/2026: o Início mostrava o rosto e o menu, só a inicial.
  test('cada filho aparece com a foto do avatar, e sem foto fica a inicial', async () => {
    install({ [ANA]: 'https://cdn.test/ana.png', [BIA]: null })
    const { container } = render(
      <ParentShell active="familia" parentName="Helena">
        <p>conteúdo</p>
      </ParentShell>,
    )
    const nav = screen.getByRole('navigation', { name: 'Área dos pais' })
    const ana = await within(nav).findByRole('link', { name: 'Ana' })
    await waitFor(() =>
      expect(ana.querySelector('img')?.getAttribute('src')).toBe('https://cdn.test/ana.png'),
    )
    const bia = within(nav).getByRole('link', { name: 'Bia' })
    expect(bia.querySelector('img')).toBeNull()
    expect(bia.textContent).toContain('B')
    expect(container.querySelectorAll('img[src="https://cdn.test/ana.png"]').length).toBe(1)
  })

  test('se as fotos não vierem, a lista aparece do mesmo jeito, com as iniciais', async () => {
    install(null)
    render(
      <ParentShell active="familia" parentName="Helena">
        <p>conteúdo</p>
      </ParentShell>,
    )
    const nav = screen.getByRole('navigation', { name: 'Área dos pais' })
    expect(await within(nav).findByRole('link', { name: 'Ana' })).toBeTruthy()
    expect(within(nav).getByRole('link', { name: 'Bia' }).querySelector('img')).toBeNull()
  })

  test('trocar a sessão limpa os nomes sem cache entre montagens', async () => {
    install(null)
    const first = render(
      <ParentShell active="familia">
        <p>conteúdo</p>
      </ParentShell>,
    )
    const nav = screen.getByRole('navigation', { name: 'Área dos pais' })
    await within(nav).findByRole('link', { name: 'Ana' })
    act(() => window.dispatchEvent(new Event('sz:session-changed')))
    await waitFor(() =>
      expect(within(nav).queryByRole('link', { name: 'Ana' }) === null).toBe(true),
    )
    first.unmount()
    globalThis.fetch = Object.assign(
      mock(async () => Response.json({}, { status: 503 })),
      { preconnect: originalFetch.preconnect },
    )
    render(
      <ParentShell active="familia">
        <p>outra sessão</p>
      </ParentShell>,
    )
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Ana' }) === null).toBe(true))
  })

  test('resposta de diretório que chega após troca de sessão não revela nomes', async () => {
    const pending: { release?: (response: Response) => void } = {}
    globalThis.fetch = Object.assign(
      async () =>
        new Promise<Response>((resolve) => {
          pending.release = resolve
        }),
      { preconnect: originalFetch.preconnect },
    )
    render(
      <ParentShell active="familia">
        <p>conteúdo</p>
      </ParentShell>,
    )
    if (!pending.release) throw new Error('Leitura ausente')
    const complete = pending.release
    await act(async () => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'sz:kids:session-change', newValue: 'nova-sessao' }),
      )
      complete(
        Response.json({
          profiles: [{ kind: 'legacy_profile', profile: profile(ANA, 'Ana', 0) }],
          nextCursor: null,
        }),
      )
      await Promise.resolve()
    })
    expect(screen.queryByRole('link', { name: 'Ana' }) === null).toBe(true)
  })

  test('perfil guardado usa o resumo e o avatar autorizado, sem consultar lista ou foto financeiras', async () => {
    const paths: string[] = []
    globalThis.fetch = Object.assign(
      mock(async (input: RequestInfo | URL) => {
        paths.push(String(input))
        return Response.json({
          profiles: [
            {
              kind: 'guarded_profile',
              profile: {
                profileId: ANA,
                label: 'Ana acompanhada',
                avatarUrl: 'https://cdn.test/ana.png',
                admission: 'ready',
                custodyKind: 'family_account',
                guardian: {
                  role: 'companion',
                  permissions: ['read_progress'],
                  authorizationVersion: 1,
                },
              },
            },
          ],
          nextCursor: null,
        })
      }),
      { preconnect: originalFetch.preconnect },
    )
    render(
      <ParentShell active="familia">
        <p>conteúdo</p>
      </ParentShell>,
    )
    const nav = screen.getByRole('navigation', { name: 'Área dos pais' })
    const link = await within(nav).findByRole('link', { name: 'Ana acompanhada' })
    expect(link.querySelector('img')?.getAttribute('src')).toBe('https://cdn.test/ana.png')
    expect(paths.every((path) => path.startsWith('/api/parents/learners?'))).toBe(true)
  })
})

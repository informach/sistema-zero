import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

/**
 * A área dos pais saiu do Kids (proposta Família #32, fase 1, 05/12/2026): as entradas antigas do
 * responsável são redirecionamentos para o Sistema Zero Família, montados com a origem lida no
 * servidor (`familiaBaseUrl`, `COMMUNITY_URL`), para qualquer pessoa e sem sessão.
 */
mock.module('server-only', () => ({}))
const nav = await import('next/navigation')
class Redirected extends Error {
  constructor(readonly target: string) {
    super(`redirect:${target}`)
  }
}
mock.module('next/navigation', () => ({
  ...nav,
  redirect: (target: string) => {
    throw new Redirected(target)
  },
}))

const FAMILIA = 'https://familia.example'
const originalEnv = process.env.COMMUNITY_URL
beforeEach(() => {
  process.env.COMMUNITY_URL = FAMILIA
})
afterEach(() => {
  if (originalEnv === undefined) delete process.env.COMMUNITY_URL
  else process.env.COMMUNITY_URL = originalEnv
  cleanup()
})

const { familiaHref } = await import('../src/server/familia-url')
const { familiaLoginNext, familiaUrlWithQuery } = await import('../src/lib/familia-handoff')
const parentLogin = (await import('../src/app/(auth)/login/responsavel/page')).default
const forgot = (await import('../src/app/(auth)/esqueci-senha/page')).default
const reset = (await import('../src/app/(auth)/redefinir-senha/page')).default
const invitation = (await import('../src/app/convite/responsavel/page')).default
const parentsHome = (await import('../src/app/pais/page')).default
const parentsMoved = (await import('../src/app/pais/[...movido]/page')).default
const oldTracking = (await import('../src/app/responsavel/page')).default
const oldHelp = (await import('../src/app/responsavel/ajuda/page')).default

type Query = Record<string, string | string[] | undefined>
const query = (value: Query = {}) => Promise.resolve(value)

/** Renderiza a página e devolve para onde ela redirecionou (`null` = não redirecionou). */
async function destination(page: Promise<ReactElement>): Promise<string | null> {
  try {
    renderToStaticMarkup(await page)
    return null
  } catch (error) {
    if (error instanceof Redirected) return error.target
    throw error
  }
}

describe('as entradas antigas do responsável levam ao Família', () => {
  test('o login do responsável vai ao login do Família; só o next conhecido segue', async () => {
    expect(await destination(parentLogin({ searchParams: query() }))).toBe(`${FAMILIA}/login`)
    expect(
      await destination(
        parentLogin({ searchParams: query({ next: '/pais/responsaveis/convite' }) }),
      ),
    ).toBe(`${FAMILIA}/login?next=${encodeURIComponent('/minha-familia/responsaveis/convite')}`)
    for (const next of [
      '/cursos/cade/aulas/1',
      'https://evil.example',
      '//evil.example',
      '/pais/x',
    ])
      expect(await destination(parentLogin({ searchParams: query({ next }) }))).toBe(
        `${FAMILIA}/login`,
      )
  })

  test('esqueci e redefinir a senha levam a consulta inteira (o código do e-mail)', async () => {
    expect(await destination(forgot({ searchParams: query() }))).toBe(`${FAMILIA}/esqueci-senha`)
    expect(
      await destination(reset({ searchParams: query({ token: 'abc.123', origem: 'email' }) })),
    ).toBe(`${FAMILIA}/redefinir-senha?token=abc.123&origem=email`)
  })

  test('o convite de responsável vai ao aceite do Família (o #token= fica com o navegador)', async () => {
    expect(await destination(invitation({ searchParams: query() }))).toBe(
      `${FAMILIA}/convite/responsavel`,
    )
  })

  test('a área dos pais e os endereços mais antigos redirecionam qualquer pessoa', async () => {
    expect(await destination(parentsHome({ searchParams: query() }))).toBe(
      `${FAMILIA}/minha-familia`,
    )
    expect(
      await destination(
        parentsMoved({
          params: Promise.resolve({ movido: ['conta', 'planos'] }),
          searchParams: query(),
        }),
      ),
    ).toBe(`${FAMILIA}/conta/compras`)
    expect(await destination(oldTracking({ searchParams: query() }))).toBe(
      `${FAMILIA}/minha-familia/criancas`,
    )
    expect(await destination(oldHelp({ searchParams: query() }))).toBe(`${FAMILIA}/ajuda`)
  })

  test('sem o endereço do Família, as portas explicam onde fica em vez de quebrar', async () => {
    delete process.env.COMMUNITY_URL
    const html = renderToStaticMarkup(await reset({ searchParams: query({ token: 'abc' }) }))
    expect(html).toContain('A conta do responsável agora fica no Sistema Zero Família')
    expect(familiaHref('/login')).toBeNull()
  })
})

describe('os auxiliares do redirecionamento', () => {
  test('a consulta inteira vai junto, repetida inclusive', () => {
    expect(familiaUrlWithQuery(new URL(FAMILIA), '/x', { a: ['1', '2'], b: 'três' })).toBe(
      `${FAMILIA}/x?a=1&a=2&b=tr%C3%AAs`,
    )
    expect(familiaUrlWithQuery(null, '/x', { a: '1' })).toBeNull()
  })

  test('o next do login só passa como endereço antigo dos pais da tabela', () => {
    expect(familiaLoginNext('/pais/conta/planos')).toBe('/conta/compras')
    expect(familiaLoginNext('/pais/familia?aba=progresso&x=1')).toBe(
      '/minha-familia/criancas?aba=progresso',
    )
    expect(familiaLoginNext('/paisagem')).toBeNull()
    expect(familiaLoginNext('/pais\\evil')).toBeNull()
    expect(familiaLoginNext(undefined)).toBeNull()
  })

  test('o endereço absoluto do Família só existe com a origem configurada', () => {
    expect(familiaHref('/login')).toBe(`${FAMILIA}/login`)
    process.env.COMMUNITY_URL = 'javascript:alert(1)'
    expect(familiaHref('/login')).toBeNull()
  })
})

describe('a "Área dos pais" do menu da criança', () => {
  test('abre a Minha família do Família em outra aba, sem encerrar a sessão da criança', async () => {
    const { UserMenu } = await import('../src/components/kids/user-menu')
    const originalFetch = globalThis.fetch
    const calls: string[] = []
    globalThis.fetch = Object.assign(
      mock(async (input: RequestInfo | URL) => {
        calls.push(String(input))
        return Response.json({})
      }),
      { preconnect: originalFetch.preconnect },
    ) as typeof fetch
    try {
      render(
        <UserMenu
          user={{
            id: '11111111-1111-4111-8111-111111111111',
            email: '',
            firstName: 'André',
            lastName: '',
            role: 'customer',
            status: 'active',
            avatarUrl: null,
            activeProfile: { accountId: '22222222-2222-4222-8222-222222222222', name: 'André' },
          }}
          parentAreaHref={`${FAMILIA}/minha-familia`}
        />,
      )
      fireEvent.click(screen.getByRole('button', { name: 'Conta' }))
      const link = screen.getByRole('link', { name: /Área dos pais/ })
      expect(link.getAttribute('href')).toBe(`${FAMILIA}/minha-familia`)
      expect(link.getAttribute('target')).toBe('_blank')
      expect(link.getAttribute('rel')).toBe('noopener noreferrer')
      fireEvent.click(link)
      expect(calls.some((url) => url.endsWith('/api/study/leave'))).toBe(false)
    } finally {
      globalThis.fetch = originalFetch
    }
  })
})

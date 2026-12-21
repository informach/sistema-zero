import { afterEach, describe, expect, mock, test } from 'bun:test'
import { StudyRequestError } from '@sistemazero/member-shell/lib/study-request'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { archiveProfile } from '../src/app/(app)/minha-familia/_components/remove-profile'
import { FamilyProfileAccess } from '../src/components/familia/parents/profiles-unavailable'
import type { ProfileView } from '../src/lib/types'
import { paginaDoTheo } from './fixtures/crianca-pagina'

// A página do filho usa o roteador (o "Tentar de novo" relê a página); o registro de módulos do
// Bun é um só, então este arquivo também troca o `next/navigation`.
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({
    back() {},
    forward() {},
    push() {},
    replace() {},
    prefetch() {},
    refresh() {},
  }),
}))
const { CriancaPaginaView } = await import('../src/components/familia/crianca/crianca-pagina')

/**
 * A área dos pais no Família (veio do Kids em 12/2026, proposta Família 1.6): o Resumo de "Minha
 * família", a página Crianças e a página de cada filho. O guia v3 dos pais (o passo a passo de
 * preparar o acesso e os seus eventos) ficou no Kids e não veio para o Resumo.
 */

const originalFetch = globalThis.fetch
const profileId = '11111111-1111-4111-8111-111111111111'
const andre: ProfileView = {
  id: profileId,
  name: 'André',
  avatarUrl: null,
  whatsapp: null,
  birthDate: null,
  publicProfileEnabled: false,
  sortOrder: 0,
}
afterEach(() => {
  globalThis.fetch = originalFetch
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

// Mesa da família, lote 3 (16/12/2026): a tela das crianças virou a visão geral
// (`components/familia/minha-familia/visao-geral.tsx`), lida no servidor; as provas dela estão em
// `tests/minha-familia.test.ts`, `tests/minha-familia-visao.test.tsx` e
// `tests/minha-familia-server.test.ts`.
test('sem vaga no acesso, o aviso leva aos planos e às vagas da família', () => {
  render(<FamilyProfileAccess />)
  expect(screen.getByRole('link', { name: 'Consultar planos' }).getAttribute('href')).toBe(
    '/conta/assinar',
  )
  expect(screen.getByRole('link', { name: 'Ver vagas da família' }).getAttribute('href')).toBe(
    '/minha-familia/criancas/nova',
  )
})

// A página do filho mudou na Mesa da família, lote 3 (16/12/2026): o cabeçalho, as abas e as
// leituras vêm do servidor. Os testes dela estão em `tests/crianca-pagina.test.tsx`; aqui fica o
// perfil de quem fez 18 anos e o arquivamento, que são da área dos pais de antes.
describe('a página do filho: os 18 anos e o arquivamento', () => {
  test('aos 18 anos o perfil segue e o aviso mostra a área adulta; arquivar passa pela confirmação', async () => {
    const calls: Array<{ path: string; method: string }> = []
    globalThis.fetch = Object.assign(
      mock(async (input: RequestInfo | URL, init?: RequestInit) => {
        const path = String(input)
        const method = init?.method ?? 'GET'
        calls.push({ path, method })
        if (method === 'DELETE') return new Response(null, { status: 409 })
        // O cadastro de antes (sem a leitura canônica): o editor de sempre, com "Arquivar perfil".
        if (path.endsWith('/cadastro')) return Response.json({ kind: 'legacy_profile', profileId })
        return Response.json({}, { status: 503 })
      }),
      { preconnect: originalFetch.preconnect },
    )
    const year = new Date().getFullYear() - 19
    const pagina = paginaDoTheo({ aba: 'perfil' })
    render(
      <CriancaPaginaView
        pagina={{
          ...pagina,
          hoje: new Date().toISOString().slice(0, 10),
          crianca: { ...pagina.crianca, id: profileId, name: 'André', birthDate: `${year}-01-01` },
          origem: { kind: 'legado', profile: { ...andre, birthDate: `${year}-01-01` } },
        }}
      />,
    )
    const aviso = screen.getByRole('region', { name: 'Aviso dos 18 anos' })
    expect(aviso.textContent).toContain(
      'André fez 18 anos. O perfil Kids continua funcionando enquanto a sua assinatura estiver ativa, com os projetos que já estão aqui. Agora André também pode ter uma conta própria na área adulta, que começa nova e usa o mesmo Estúdio.',
    )
    expect(
      within(aviso)
        .getByRole('link', { name: /Conhecer a área adulta/ })
        .getAttribute('href'),
    ).toBe(
      'https://sistemazero.com.br/pro/comunidade-dos-criadores/oferta/continuar?utm_source=plataforma&utm_medium=app&utm_content=pais-perfil-18',
    )
    // Arquivar passa pela confirmação do editor antes de qualquer pedido.
    fireEvent.click(await screen.findByRole('button', { name: /Arquivar perfil/ }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog.textContent).toContain('Arquivar o perfil de André?')
    // O perfil de quem fez 18 anos não é chamado de criança.
    expect(dialog.textContent).not.toContain('criança')
    expect(calls.some((call) => call.method === 'DELETE')).toBe(false)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Arquivar' }))
    await waitFor(() =>
      expect(calls).toContainEqual({ path: `/api/profiles/${profileId}`, method: 'DELETE' }),
    )
  })

  test('arquivar com login antigo leva o código do servidor (o atalho "Confirmar que é você")', async () => {
    globalThis.fetch = Object.assign(
      mock(async () =>
        Response.json({ error: { code: 'PARENT_REAUTH_REQUIRED' } }, { status: 403 }),
      ),
      { preconnect: originalFetch.preconnect },
    )
    const reauth = await archiveProfile(profileId).catch((error: unknown) => error)
    expect(reauth).toBeInstanceOf(StudyRequestError)
    expect((reauth as StudyRequestError).code).toBe('PARENT_REAUTH_REQUIRED')

    globalThis.fetch = Object.assign(
      mock(async () => new Response('<html>erro</html>', { status: 502 })),
      { preconnect: originalFetch.preconnect },
    )
    const failed = await archiveProfile(profileId).catch((error: unknown) => error)
    expect(failed).toBeInstanceOf(StudyRequestError)
    expect((failed as StudyRequestError).code).toBe('PROFILE_ARCHIVE_FAILED')
    expect((failed as StudyRequestError).message).toBe(
      'Não foi possível arquivar o perfil. Tente novamente.',
    )
  })
})

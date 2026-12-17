import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { parentDashboardFixture } from '../../core/tests/fixtures/parent-dashboard'
import { ParentsClient } from '../src/app/(app)/minha-familia/parents-client'
import { lido } from '../src/lib/home-data'
import { guardaDoTheo, paginaDoTheo, THEO } from './fixtures/crianca-pagina'

// A página da criança usa o roteador (o "Tentar de novo" relê a página); o registro de módulos do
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

const id = '11111111-1111-4111-8111-111111111111'
const guardianId = '22222222-2222-4222-8222-222222222222'
const profile: GuardedProfileSummary = {
  profileId: id,
  label: 'Sofia',
  avatarUrl: null,
  admission: 'ready',
  custodyKind: 'family_account',
  guardian: { role: 'companion', permissions: ['read_progress'], authorizationVersion: 2 },
}
const originalFetch = globalThis.fetch
let paths: string[] = []
function install() {
  paths = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const path = String(input)
      paths.push(path)
      if (path.endsWith('/controls')) return Response.json({ controls: DEFAULT_PARENT_CONTROLS })
      return Response.json({}, { status: 503 })
    },
    { preconnect: originalFetch.preconnect },
  )
}
afterEach(() => {
  globalThis.fetch = originalFetch
  window.history.replaceState(null, '', '/')
})

describe('percurso parental por guarda', () => {
  // A página da criança (Mesa da família, lote 3) vem lida do servidor: as abas e os blocos seguem
  // as permissões da guarda, e o navegador não pede o que a guarda não alcança.
  const abas = () =>
    within(screen.getByRole('navigation', { name: 'Partes da página de Theo' }))
      .getAllByRole('link')
      .map((link) => [link.textContent, link.getAttribute('aria-current') === 'page'])

  test('responsável acompanhante com organização abre o mesmo cadastro canônico', async () => {
    install()
    render(
      <CriancaPaginaView
        pagina={paginaDoTheo({
          aba: 'perfil',
          guarda: guardaDoTheo('companion', ['organize_activities']),
        })}
      />,
    )
    await waitFor(() => expect(paths.includes(`/api/familia/children/${THEO}/cadastro`)).toBe(true))
    expect(screen.queryByText('Seu acompanhamento') === null).toBe(true)
    expect(paths.some((path) => path.startsWith('/api/profiles/'))).toBe(false)
  })

  test('B acompanha a semana sem compra, cadastro privado, controles ou acesso a aparelhos', () => {
    install()
    const pagina = paginaDoTheo({ guarda: guardaDoTheo('companion', ['read_progress']) })
    const semana = pagina.semana
    if (!semana) throw new Error('semana ausente')
    const painel = ParentDashboardSchema.parse({
      ...parentDashboardFixture(THEO),
      counts: { badges: 7, coursesInProgress: 2, coursesCompleted: 3, submissions: 4 },
    })
    render(
      <CriancaPaginaView pagina={{ ...pagina, semana: { ...semana, painel: lido(painel) } }} />,
    )
    expect(
      screen.getByRole('heading', { name: 'No total' }).closest('section')?.textContent,
    ).toContain('Cursos concluídos3')
    expect(abas()).toEqual([
      ['Semana', true],
      // As criações (16/12/2026) também são de quem acompanha (`read_progress`).
      ['Criações', false],
      ['Perfil', false],
    ])
    expect(screen.queryByLabelText('Nome completo da criança') === null).toBe(true)
    expect(screen.queryByText('Pedidos do Mural') === null).toBe(true)
    // Tudo veio lido do servidor: o navegador não pede nada.
    expect(paths).toEqual([])
  })

  test('abas respeitam a delegação sem entrar em uma ação recusada', async () => {
    install()
    render(
      <CriancaPaginaView
        pagina={paginaDoTheo({
          aba: 'semana',
          guarda: guardaDoTheo('companion', ['manage_consents']),
        })}
      />,
    )
    // Sem acompanhar a semana, a página abre na primeira aba que a guarda alcança.
    expect(abas()).toEqual([
      ['LimitesLimites e aparelhos', true],
      ['Autorizações1 esperando sua decisão', false],
      ['Perfil', false],
    ])
    expect(screen.getByRole('switch', { name: /conversar com o Zappy/ })).toBeTruthy()
    // Sem organizar: nada de aparelhos.
    expect(screen.queryByRole('heading', { name: 'Aparelhos' }) === null).toBe(true)
    expect(paths.some((path) => /\/usage$|\/cadastro$|children-stats|\/grants/.test(path))).toBe(
      false,
    )
  })

  // A visão geral da família com a criança da guarda nova (sem vaga paga, sem o Arquipélago e com
  // as decisões lidas no servidor) está em `tests/minha-familia-visao.test.tsx` e
  // `tests/minha-familia-server.test.ts` (Mesa da família, lote 3, 16/12/2026).
  test('Início mostra a criança guardada sem orientar o convidado a criar um primeiro perfil', () => {
    install()
    render(
      <ParentsClient
        accountId={guardianId}
        parentName="Bia"
        initialProfiles={[]}
        guardedProfiles={[profile]}
        profileAllowance={{ kind: 'none' }}
        avatarPhotoByProfile={{}}
      />,
    )
    // Com o acompanhamento do progresso, a linha é a mesma do formato antigo (nome e semana).
    expect(screen.getByRole('link', { name: /Sofia/ }).getAttribute('href')).toBe(
      `/minha-familia/crianca/${id}`,
    )
    expect(screen.queryByText(/Vamos preparar a primeira entrada|Comece criando/) === null).toBe(
      true,
    )
    expect(paths.some((path) => path.includes('children-stats'))).toBe(true)
  })

  test('sem acompanhar o progresso, a criança da guarda nova fica só com a identidade', () => {
    install()
    const companion: GuardedProfileSummary = {
      ...profile,
      guardian: { ...profile.guardian, permissions: ['organize_activities'] },
    }
    render(
      <ParentsClient
        accountId={guardianId}
        parentName="Bia"
        initialProfiles={[]}
        guardedProfiles={[companion]}
        profileAllowance={{ kind: 'none' }}
        avatarPhotoByProfile={{}}
      />,
    )
    expect(
      screen.getByRole('link', { name: /Sofia Responsável acompanhante/ }).getAttribute('href'),
    ).toBe(`/minha-familia/crianca/${id}`)
    expect(paths.some((path) => path.includes('children-stats'))).toBe(false)
  })
})

describe('relatório mínimo sem valores inventados', () => {
  function semanaCom(painel: NonNullable<ReturnType<typeof paginaDoTheo>['semana']>['painel']) {
    const pagina = paginaDoTheo({ guarda: guardaDoTheo('companion', ['read_progress']) })
    const semana = pagina.semana
    if (!semana) throw new Error('semana ausente')
    return { ...pagina, semana: { ...semana, painel } }
  }

  test('em preparação é um estado próprio, sem estatísticas preenchidas com zeros', () => {
    install()
    render(<CriancaPaginaView pagina={semanaCom({ state: 'pendente' })} />)
    expect(screen.getByText('Em preparação')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'No total' }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Tentar de novo' }) === null).toBe(true)
  })

  test('a leitura que falhou diz que não deu para ler e oferece tentar de novo', () => {
    install()
    render(<CriancaPaginaView pagina={semanaCom({ state: 'falhou' })} />)
    expect(screen.getByText(/A semana de Theo não carregou/)).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'No total' }) === null).toBe(true)
    expect(screen.getAllByRole('button', { name: 'Tentar de novo' }).length).toBeGreaterThan(0)
  })

  test('zero registrado e recorte da prática preservam seus significados', () => {
    install()
    const value = ParentDashboardSchema.parse({
      ...parentDashboardFixture(THEO),
      skills: { week: [], month: [{ skill: 'testar', count: 3 }], highlight: null },
      limits: { skills: true, topics: true },
    })
    render(<CriancaPaginaView pagina={semanaCom(lido(value))} />)
    expect(screen.getByText(/não mede o quanto sabe/)).toBeTruthy()
    expect(screen.getByText('Nenhuma habilidade marcada nesta semana.')).toBeTruthy()
    expect(screen.getByText(/Esta lista mostra um recorte/)).toBeTruthy()
    expect(
      screen.getByRole('heading', { name: 'No total' }).closest('section')?.textContent,
    ).toContain('Cursos concluídos0')
  })
})

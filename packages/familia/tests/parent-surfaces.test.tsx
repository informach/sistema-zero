import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { parentDashboardFixture } from '../../core/tests/fixtures/parent-dashboard'
import { ChildProgress } from '../src/app/(app)/minha-familia/_components/child-progress'
import type { ChildrenStats } from '../src/app/(app)/minha-familia/_components/use-children-stats'
import { WeeklyReportToggle } from '../src/app/(app)/minha-familia/_components/weekly-report-toggle'
import { KidsOriginProvider } from '../src/components/familia/parents/kids-origin'

/**
 * O progresso de uma criança e o resumo da semana por e-mail, na área dos pais do Família (vieram
 * do `parent-surfaces.test.tsx` do Kids; os créditos, as compras e a Ajuda continuam lá).
 */

const originalFetch = globalThis.fetch
const originalUrl = window.location.href
function setBrowserUrl(url: string) {
  if (
    !('happyDOM' in window) ||
    !window.happyDOM ||
    typeof window.happyDOM !== 'object' ||
    !('setURL' in window.happyDOM) ||
    typeof window.happyDOM.setURL !== 'function'
  )
    throw new Error('Janela do navegador de teste ausente.')
  window.happyDOM.setURL(url)
}

const profileId = '11111111-1111-4111-8111-111111111111'
const child: ParentDashboard = {
  ...parentDashboardFixture(profileId),
  gamification: { state: 'recorded', xp: 480, streak: { current: 4, best: 8 } },
  counts: { badges: 3, coursesInProgress: 2, coursesCompleted: 1, submissions: 5 },
  week: {
    xpEarned: 80,
    lessonsCompleted: 2,
    quizzesPassed: 1,
    badgesUnlocked: 1,
    submissionsSubmitted: 1,
  },
}

function installFetch(handler: (path: string, method: string, init?: RequestInit) => Response) {
  const calls: Array<{ path: string; method: string; body?: unknown }> = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      const method = init?.method ?? 'GET'
      calls.push({ path, method, body: init?.body })
      return handler(path, method, init)
    }),
    { preconnect: originalFetch.preconnect },
  )
  return calls
}

afterEach(() => {
  globalThis.fetch = originalFetch
  setBrowserUrl(originalUrl)
})

describe('o progresso de uma criança', () => {
  test('jogos indisponíveis não viram zero e os extras não consultados são explícitos', async () => {
    installFetch(() => Response.json({}, { status: 503 }))
    render(
      <ChildProgress
        profileId={profileId}
        name="Lia"
        stats={{ state: 'ready', children: [child] }}
      />,
    )
    const week = screen.getByRole('region', { name: 'Esta semana' })
    expect(within(week).getByText('80')).toBeTruthy()
    expect(within(week).getByText('Aulas concluídas')).toBeTruthy()
    expect(await screen.findByText('Não foi possível consultar os jogos agora.')).toBeTruthy()
    expect(
      screen.getByText(
        'Ferramentas, ranking e publicações pendentes não foram consultados neste resumo.',
      ),
    ).toBeTruthy()
    expect(screen.queryByText('0 jogos publicados')).toBeNull()
    // Trilhas por faixa (U2): as trilhas da faixa no lugar da Jornada.
    const tracks = screen.getByRole('region', { name: 'Trilhas de Lia' })
    expect(within(tracks).getByText('Criação de Jogos · Explorador')).toBeTruthy()
    expect(within(tracks).getByText('3 de 8 · agora: A Chave do Farol')).toBeTruthy()
    expect(within(tracks).getByText(/Desafio é opcional/)).toBeTruthy()
    const totals = screen.getByRole('region', { name: 'No total' })
    expect(within(totals).getByText('480')).toBeTruthy()
    expect(within(totals).getByText('4')).toBeTruthy()
    expect(within(totals).getByText('8')).toBeTruthy()
  })

  test('XP não registrado não é zero e cartão conserva o jogo factual do canal parental', async () => {
    setBrowserUrl('https://familia.test/minha-familia/acompanhamento')
    installFetch(() =>
      Response.json({
        profileId,
        state: 'available',
        games: [
          {
            id: '22222222-2222-4222-8222-222222222222',
            title: 'Corre Dino',
            playId: 'play-1',
            publishedAt: '2026-12-03T12:00:00Z',
          },
        ],
        nextCursor: null,
      }),
    )
    // O jogo da criança toca no `/jogar` do Kids: o link e o cartão usam a origem do Kids.
    render(
      <KidsOriginProvider origin="https://kids.test">
        <ChildProgress
          profileId={profileId}
          stats={{ state: 'ready', children: [parentDashboardFixture(profileId)] }}
        />
      </KidsOriginProvider>,
    )
    expect(screen.getByText('XP e dias seguidos ainda não têm registro neste perfil.')).toBeTruthy()
    expect(within(screen.getByRole('region', { name: 'No total' })).queryByText('XP')).toBeNull()
    const games = screen.getByRole('region', { name: 'Jogos publicados nesta semana' })
    expect(
      (await within(games).findByRole('link', { name: /^Corre Dino/ })).getAttribute('href'),
    ).toBe('https://kids.test/jogar/play-1')
    fireEvent.click(within(games).getByRole('button', { name: /Cartão do jogo/ }))
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  // O e-mail semanal manda desligar o resumo no Acompanhamento: o interruptor não pode depender
  // de a criança ter números nem de a consulta ter dado certo.
  test('o que vai ao lado aparece em todo estado', () => {
    const aside = <p>interruptor do resumo</p>
    const estados: ChildrenStats[] = [
      { state: 'loading' },
      { state: 'failed' },
      { state: 'ready', children: [] },
      { state: 'ready', children: [child] },
    ]
    for (const stats of estados) {
      const view = render(<ChildProgress profileId={profileId} stats={stats} aside={aside} />)
      expect(screen.getByText('interruptor do resumo')).toBeTruthy()
      view.unmount()
    }
  })

  test('só o perfil pendente do lote recebe o aviso de preparação', () => {
    const stats: ChildrenStats = { state: 'ready', children: [child], pendingProfileIds: ['outra'] }
    const view = render(<ChildProgress profileId="outra" stats={stats} />)
    expect(screen.getByText(/O acompanhamento está em preparação/)).toBeTruthy()
    view.rerender(<ChildProgress profileId={profileId} stats={stats} />)
    expect(screen.queryByText(/O acompanhamento está em preparação/)).toBeNull()
  })

  test('falha da consulta oferece tentar de novo; criança sem dados ganha um recado', () => {
    const failed = render(<ChildProgress profileId={profileId} stats={{ state: 'failed' }} />)
    expect(
      screen.getByText('Não foi possível abrir o acompanhamento agora. Tente novamente.'),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: /Tentar de novo/ })).toBeTruthy()
    failed.unmount()
    render(<ChildProgress profileId="outra" stats={{ state: 'ready', children: [child] }} />)
    expect(
      screen.getByText('Não foi possível abrir o acompanhamento agora. Tente novamente.'),
    ).toBeTruthy()
  })
})

describe('os cartões da conta', () => {
  test('o resumo da semana é um interruptor que grava a escolha', async () => {
    const calls = installFetch((path, method) => {
      if (path === '/api/familia/report-prefs' && method === 'PUT')
        return Response.json({ disabled: true })
      if (path === '/api/familia/report-prefs') return Response.json({ disabled: false })
      throw new Error(`fetch de teste não previsto: ${method} ${path}`)
    })
    render(<WeeklyReportToggle />)
    const toggle = await screen.findByRole('switch', {
      name: /Receber o resumo da semana por e-mail/,
    })
    expect((toggle as HTMLInputElement).checked).toBe(true)
    fireEvent.click(toggle)
    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PUT')?.body).toBe(
        JSON.stringify({ disabled: true }),
      ),
    )
    await waitFor(() => expect((toggle as HTMLInputElement).checked).toBe(false))
  })

  test('falha na leitura não deixa o interruptor do resumo na tela', async () => {
    const calls = installFetch(() => {
      throw new TypeError('offline')
    })
    render(<WeeklyReportToggle />)
    await waitFor(() => expect(calls.length).toBe(1))
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(screen.queryByRole('switch') === null).toBe(true)
  })
})

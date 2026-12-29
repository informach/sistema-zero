import { describe, expect, mock, test } from 'bun:test'
import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import type { ParentControls } from '@sistemazero/core/parent-controls'
import { formatUsageDuration } from '@sistemazero/core/usage-time'
import { fireEvent, render, screen, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ReactNode } from 'react'
import { practicedThisWeek } from '../src/lib/child-week'
import { FALHOU, type HomeChild, lido } from '../src/lib/home-data'

// O roteador da prova: outros arquivos da suíte trocam o `next/navigation` (o registro de módulos
// do Bun é um só), então este arquivo também troca, com o `refresh` que cada teste observa.
let refreshAtual: () => void = () => {}
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({
    back() {},
    forward() {},
    push() {},
    replace() {},
    prefetch() {},
    refresh: () => refreshAtual(),
  }),
}))
const { ChildWeekCard, ChildWeekSection } = await import(
  '../src/components/familia/home/child-week'
)

/**
 * O cartão da criança no Início (Mesa da família, lote 2): tudo vem lido do servidor. Leitura que
 * falhou nunca vira zero, "não praticou" nem "sem limite" (prancha InicioIncompleto).
 */
const ID = '44444444-aaaa-4444-8444-444444444444'

function stats(overrides: Partial<ParentDashboard> = {}): ParentDashboard {
  return {
    profileId: ID,
    counts: { badges: 0, coursesInProgress: 1, coursesCompleted: 0, submissions: 0 },
    courses: [
      {
        courseId: '55555555-aaaa-4555-8555-555555555555',
        title: 'Cadê Todo Mundo?',
        currentLesson: 2,
        totalLessons: 3,
        completedLessons: 1,
      },
    ],
    week: {
      xpEarned: 0,
      lessonsCompleted: 1,
      quizzesPassed: 0,
      badgesUnlocked: 0,
      submissionsSubmitted: 0,
    },
    skills: { week: [{ skill: 'testar', count: 3 }], month: [], highlight: null },
    ...overrides,
  } as unknown as ParentDashboard
}

function child(overrides: Partial<HomeChild> = {}): HomeChild {
  return {
    id: ID,
    name: 'Theo',
    photoUrl: null,
    band: 'explorador',
    stats: lido(stats()),
    notes: lido([]),
    usage: lido({ todaySeconds: 1500, weekSeconds: 3000, activeDays: 4, days: [] }),
    controls: lido({ dailyLimitMinutes: 90 } as ParentControls),
    games: null,
    ...overrides,
  }
}

function withRouter(node: ReactNode, refresh = () => {}) {
  refreshAtual = refresh
  return node
}

describe('o cartão da criança no Início', () => {
  test('a semana lida mostra o que praticou, o curso atual e o tempo contra o limite', () => {
    render(withRouter(<ChildWeekCard child={child()} />))
    const card = within(screen.getByRole('article', { name: 'Theo' }))
    const [testar] = practicedThisWeek(stats())
    expect(card.getByText(`${testar?.title} · ${testar?.times}`)).toBeTruthy()
    expect(card.getByText('Cadê Todo Mundo?')).toBeTruthy()
    expect(card.getByText('1 curso em andamento')).toBeTruthy()
    expect(
      card.getByText(
        `Hoje ${formatUsageDuration(1500)} de ${formatUsageDuration(5400)} · 4 de 7 dias na semana`,
      ),
    ).toBeTruthy()
    expect(card.getByRole('link', { name: 'Ver a semana de Theo' })).toBeTruthy()
    expect(card.queryByText('Não deu para ler agora') === null).toBe(true)
  })

  test('a semana que falhou diz que não carregou, oferece tentar de novo e nunca vira zero', () => {
    const refresh = mock(() => {})
    render(withRouter(<ChildWeekCard child={child({ stats: FALHOU })} />, refresh))
    const card = within(screen.getByRole('article', { name: 'Theo' }))
    expect(card.getByText('Não deu para ler agora')).toBeTruthy()
    expect(card.getByText('A semana de Theo não carregou.')).toBeTruthy()
    expect(card.getByText(/Isso não quer dizer que Theo não estudou/)).toBeTruthy()
    expect(card.getByRole('link', { name: 'Continua assim? Fale com a equipe' })).toBeTruthy()
    expect(card.getByText('Limites e autorizações continuam valendo.')).toBeTruthy()
    const limites = card.getByRole('link', { name: 'Ver limites de Theo' }).getAttribute('href')
    expect(limites).toBe(`/minha-familia/crianca/${ID}?aba=limites`)
    // Nada da semana aparece como se fosse zero.
    expect(card.queryByText('Praticou') === null).toBe(true)
    expect(card.queryByText(/em andamento/) === null).toBe(true)
    expect(card.queryByText(/Ainda não começou/) === null).toBe(true)
    fireEvent.click(card.getByRole('button', { name: 'Tentar de novo' }))
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  test('limite que não carregou não vira "sem limite"; o tempo que não carregou não vira zero', () => {
    render(withRouter(<ChildWeekCard child={child({ controls: FALHOU })} />))
    expect(screen.getByText(`Hoje ${formatUsageDuration(1500)}`)).toBeTruthy()
    expect(screen.queryByText(/sem limite/) === null).toBe(true)
  })

  test('sem limite diário, só com a resposta explícita, e com o "Definir"', () => {
    render(
      withRouter(
        <ChildWeekCard
          child={child({
            controls: lido({ dailyLimitMinutes: null } as ParentControls),
          })}
        />,
      ),
    )
    expect(screen.getByText(/sem limite diário ·/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Definir' }).getAttribute('href')).toBe(
      `/minha-familia/crianca/${ID}?aba=limites`,
    )
  })

  test('o tempo que falhou diz que não carregou', () => {
    render(withRouter(<ChildWeekCard child={child({ usage: FALHOU })} />))
    expect(screen.getByText('O tempo de hoje não carregou.')).toBeTruthy()
  })

  test.each([
    { completed: 0, title: 'Por onde começar no Kids?' },
    { completed: 1, title: 'Hora de escolher o próximo desafio.' },
  ])('sem curso em andamento e com $completed concluído(s), sugere atividade para o perfil', ({
    completed,
    title,
  }) => {
    render(
      withRouter(
        <ChildWeekCard
          child={child({
            stats: lido(
              stats({
                courses: [],
                counts: {
                  badges: 0,
                  coursesInProgress: 0,
                  coursesCompleted: completed,
                  submissions: 0,
                },
              }),
            ),
          })}
        />,
      ),
    )
    expect(screen.getByText(title)).toBeTruthy()
    expect(
      screen.getByText('Você pode sugerir uma atividade e deixar a escolha com Theo.'),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Sugerir uma atividade' }).getAttribute('href')).toBe(
      `/aprender/bibliotecas?crianca=${ID}`,
    )
  })

  test('uma criança: o título é dela e o link leva à página dela', () => {
    render(withRouter(<ChildWeekSection criancas={[child()]} />))
    expect(screen.getByRole('heading', { name: 'A semana de Theo' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Abrir a página de Theo' })).toBeTruthy()
  })
})

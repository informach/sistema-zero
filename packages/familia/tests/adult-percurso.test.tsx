import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { CourseNextStepEntry } from '@sistemazero/core/learning-identity'
import type { MyCourseView } from '@sistemazero/member-shell/lib/types'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import { Percurso } from '../src/components/familia/aprender/percurso'
import { fraseDoRanking } from '../src/components/familia/learn/sair-do-ranking'
import {
  conquistasDoPercurso,
  cursosDoPercurso,
  fraseDaSemana,
  fraseDoXp,
  linhasOndeParei,
  type PercursoDados,
} from '../src/lib/aprender-percurso'
import { FALHOU } from '../src/lib/home-data'

/**
 * Seu percurso (Mesa da família, lote 4, prancha Percurso): a semana sem contador que cobra, os
 * cursos, "Onde parei" com a ideia para casa, as conquistas sóbrias e o ranking desligado de saída.
 */
const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

const router = {
  back() {},
  forward() {},
  push() {},
  replace() {},
  prefetch() {},
  refresh() {},
  hmrRefresh() {},
}
const comRoteador = (children: ReactNode) => (
  <AppRouterContext.Provider value={router as never}>{children}</AppRouterContext.Provider>
)

const VIEWER = '99999999-aaaa-4999-8999-999999999999'
const COURSE_A = 'aaaaaaaa-0000-4000-8000-000000000001'
const COURSE_B = 'aaaaaaaa-0000-4000-8000-000000000002'
const LESSON = 'bbbbbbbb-0000-4000-8000-000000000001'

const curso = (
  courseId: string,
  slug: string,
  title: string,
  completed: number,
  total: number,
): MyCourseView =>
  ({
    courseId,
    courseSlug: slug,
    title,
    continueLessonId: LESSON,
    progress: { completedLessons: completed, totalLessons: total, percent: 0 },
  }) as unknown as MyCourseView

const anotacao = (fields: Partial<CourseNextStepEntry>): CourseNextStepEntry => ({
  kind: 'onde_parei',
  courseId: COURSE_A,
  courseSlug: 'telas-em-casa',
  courseTitle: 'Telas em casa',
  lessonId: LESSON,
  lessonNumber: 4,
  lessonTitle: 'Combinados',
  text: 'Combinar o horário das telas com a família.',
  spoken: false,
  updatedAt: '2026-12-15T12:00:00.000Z',
  doneAt: null,
  ...fields,
})

describe('as regras do percurso', () => {
  test('a frase da semana não cobra: dois dias já contam', () => {
    expect(fraseDaSemana(2)).toEqual({
      antes: 'Você estudou em ',
      destaque: '2 dias',
      depois: ' nesta semana. Estudar dois dias por semana já conta.',
    })
    expect(fraseDaSemana(0).depois).toBe(' ainda. Uma aula curta já conta.')
  })

  test('os cursos sem repetir: concluídos e em andamento (o mais adiantado primeiro)', () => {
    const cursos = cursosDoPercurso([
      curso(COURSE_A, 'telas-em-casa', 'Telas em casa', 2, 6),
      curso(COURSE_B, 'jogos', 'Jogos', 5, 6),
      curso(COURSE_B, 'jogos', 'Jogos', 5, 6),
      curso('aaaaaaaa-0000-4000-8000-000000000003', 'feito', 'Feito', 4, 4),
      curso('aaaaaaaa-0000-4000-8000-000000000004', 'novo', 'Novo', 0, 4),
    ])
    expect(cursos.concluidos).toBe(1)
    expect(cursos.emAndamento.map((c) => c.slug)).toEqual(['jogos', 'telas-em-casa'])
  })

  test('"Onde parei": as anotações primeiro; curso sem anotação diz quantas aulas fez', () => {
    const linhas = linhasOndeParei(
      [anotacao({}), anotacao({ kind: 'ideia', updatedAt: '2026-12-16T10:00:00.000Z' })],
      cursosDoPercurso([
        curso(COURSE_A, 'telas-em-casa', 'Telas em casa', 2, 6),
        curso(COURSE_B, 'jogos', 'Jogos', 1, 6),
      ]).emAndamento,
    )
    expect(linhas.map((l) => l.tipo)).toEqual(['ideia', 'onde_parei', 'sem_anotacao'])
    expect(linhas[2]).toMatchObject({ curso: 'Jogos', feitas: 1, total: 6 })
  })

  test('conquistas sóbrias: as feitas e as próximas até três', () => {
    const conquistas = conquistasDoPercurso([
      { slug: 'first-lesson', unlockedAt: '2026-12-01T12:00:00.000Z' },
      { slug: 'course-complete', unlockedAt: null },
      { slug: 'first-showcase', unlockedAt: null },
      { slug: 'slug-desconhecido', unlockedAt: '2026-12-02T12:00:00.000Z' },
    ])
    expect(conquistas.map((c) => c.slug)).toEqual([
      'first-lesson',
      'course-complete',
      'first-showcase',
    ])
  })

  test('o XP do mês e as frases do ranking (quem não escolheu não aparece)', () => {
    expect(fraseDoXp(80)).toBe('Sua experiência: 80 XP neste mês.')
    expect(fraseDoXp(null)).toBe('Sua experiência: nenhum XP neste mês ainda.')
    expect(fraseDoRanking({ aparece: false, escolheu: false })).toContain('quem não escolhe')
    expect(fraseDoRanking({ aparece: true, escolheu: true })).toContain('Ligado')
  })
})

const dados = (fields: Partial<PercursoDados> = {}): PercursoDados => ({
  ritmo: {
    state: 'ok',
    value: {
      weekDays: [true, false, true, false, false, false, false],
      onVacation: false,
      vacationUntil: null,
    },
  },
  cursos: {
    state: 'ok',
    value: cursosDoPercurso([curso(COURSE_A, 'telas-em-casa', 'Telas em casa', 2, 6)]),
  },
  anotacoes: { state: 'ok', value: [anotacao({ kind: 'ideia' })] },
  conquistas: { state: 'ok', value: [] },
  ranking: { state: 'ok', value: { foraDoPlano: false, xpDoMes: 80 } },
  readOnly: false,
  ...fields,
})

function api(handler: (path: string, init?: RequestInit) => Response | undefined) {
  const calls: { path: string; method: string; body: unknown }[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      calls.push({
        path,
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      })
      const answer = handler(path, init)
      if (answer) return answer
      if (path === '/api/members/preferences')
        return Response.json({
          platform: null,
          leagueVisibility: { selfOnly: true, chosen: false },
        })
      return Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
    }),
    { preconnect: originalFetch.preconnect },
  )
  return calls
}

describe('a tela do percurso', () => {
  test('o ranking em conferência não atribui XP nem recomenda repetir a leitura', () => {
    render(
      comRoteador(
        <Percurso
          dados={dados({ ranking: { state: 'ok', value: { pendente: true } } })}
          viewerId={null}
        />,
      ),
    )
    expect(screen.getByText(/ranking aguarda a conferência/i)).toBeTruthy()
    expect(screen.queryByText('Ver o ranking')).toBeNull()
    expect(screen.queryByText(/experiência do mês não carregou/)).toBeNull()
    expect(document.querySelector('[data-sz-falha]')).toBeNull()
  })
  test('a equipe fica fora da competição e não recebe um controle de participação', () => {
    render(
      comRoteador(
        <Percurso
          dados={dados({ ranking: { state: 'ok', value: { equipe: true } } })}
          viewerId={VIEWER}
        />,
      ),
    )
    expect(screen.getByText(/Contas da equipe não participam/)).toBeTruthy()
    expect(screen.queryByText('Ver o ranking')).toBeNull()
    expect(screen.queryByText(/Aparecer no ranking/)).toBeNull()
    expect(screen.queryByText('Não deu para ler agora.')).toBeNull()
  })
  test('a semana, a ideia marcada como feita e o ranking desligado de saída', async () => {
    const calls = api((path, init) =>
      path.endsWith('/next-step/idea') && init?.method === 'PATCH'
        ? Response.json({
            nextStep: { ...anotacao({ kind: 'ideia' }), doneAt: '2026-12-16T12:00:00.000Z' },
          })
        : undefined,
    )
    render(comRoteador(<Percurso dados={dados()} viewerId={VIEWER} />))
    expect(screen.getByText('2 dias')).toBeTruthy()
    expect(screen.getByText('Ideia para casa')).toBeTruthy()
    fireEvent.click(
      screen.getByRole('button', { name: 'Marcar como feita: ideia de Telas em casa' }),
    )
    expect(await screen.findByText('Ideia marcada como feita.')).toBeTruthy()
    const patch = calls.find((call) => call.method === 'PATCH')
    expect(patch?.path).toBe('/api/members/courses/telas-em-casa/next-step/idea')
    expect(patch?.body).toEqual({ done: true })
    expect(screen.getByRole('button', { name: 'Desfazer: ideia de Telas em casa' })).toBeTruthy()
    // O aviso de salvo tem o seu "Desfazer" (8 s), que grava a volta.
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    await waitFor(() =>
      expect(calls.filter((call) => call.method === 'PATCH').length === 2).toBe(true),
    )
    expect(calls.filter((call) => call.method === 'PATCH')[1]?.body).toEqual({ done: false })
    // Ranking: desligado para quem nunca escolheu, e a tela diz por quê.
    const chave = await screen.findByRole('switch')
    await waitFor(() => expect(chave.getAttribute('aria-checked')).toBe('false'))
    expect(await screen.findByText(/quem não escolhe não aparece/)).toBeTruthy()
    expect(screen.getByText('Sua experiência: 80 XP neste mês.')).toBeTruthy()
  })

  test('a ideia apagada na aula (404 do members) sai da lista', async () => {
    api((path) =>
      path.endsWith('/next-step/idea')
        ? Response.json({ error: { code: 'COURSE_IDEA_NOT_FOUND' } }, { status: 404 })
        : undefined,
    )
    render(comRoteador(<Percurso dados={dados()} viewerId={VIEWER} />))
    fireEvent.click(
      screen.getByRole('button', { name: 'Marcar como feita: ideia de Telas em casa' }),
    )
    expect(await screen.findByText('Esta ideia já tinha sido apagada na aula.')).toBeTruthy()
    expect(screen.queryByText('Ideia para casa') === null).toBe(true)
  })

  test('cada parte que falhou diz que falhou, nunca zero', () => {
    api(() => undefined)
    render(
      comRoteador(
        <Percurso
          dados={dados({ ritmo: FALHOU, cursos: FALHOU, anotacoes: FALHOU, ranking: FALHOU })}
          viewerId={VIEWER}
        />,
      ),
    )
    expect(screen.getAllByText('Não deu para ler agora').length).toBeGreaterThanOrEqual(4)
    expect(screen.queryByText(/estudou em/) === null).toBe(true)
  })
})

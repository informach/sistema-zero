import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'

/**
 * E-9, a área Oficinas (happy-dom): quem conduz, as oficinas escolhidas e a agenda com a turma do
 * live, e as ações que chamam o BFF. O fetch é dublê.
 */
const refreshes: number[] = []
const previousNavigation = { ...(await import('next/navigation')) }
mock.module('next/navigation', () => ({
  ...previousNavigation,
  useRouter: () => ({ refresh: () => refreshes.push(1), push() {}, replace() {} }),
  usePathname: () => '/oficinas',
}))
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})
const posts: Array<{ url: string; body: unknown }> = []
const realFetch = globalThis.fetch
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  posts.push({ url: String(url), body: init?.body ? JSON.parse(String(init.body)) : null })
  return Response.json({ schedule: { materialization: { state: 'done' } } }, { status: 201 })
}) as typeof fetch
afterAll(() => {
  globalThis.fetch = realFetch
})

const { OficinasView } = await import('../src/components/screens/oficinas-screen')
afterEach(() => cleanup())
const U = (n: number) => `00000000-0000-4000-8000-00000000000${n}`
const at = '2027-03-01T12:00:00.000Z'

function dados(over: Record<string, unknown> = {}) {
  return {
    organizes: true,
    classes: [{ id: U(1), name: '5º A' }] as never,
    people: [{ userId: U(2), name: 'Paula', email: 'paula@a.br', status: 'active' }] as never,
    delegations: {
      delegations: [
        {
          id: U(3),
          userId: U(2),
          name: 'Paula',
          label: 'professor' as const,
          actions: ['conduct' as const],
          allClasses: true,
          classIds: [],
          formats: ['onsite' as const],
          startsOn: '2027-03-01',
          endsOn: '2027-06-30',
          status: 'ativa' as const,
          createdAt: at,
          revokedAt: null,
        },
      ],
      limits: {
        educatorsPerUnit: 2,
        simultaneousRooms: 1,
        formats: ['onsite' as const],
        studentsPerEncounter: 40,
        endsOn: '2027-06-30',
      },
      educatorsInUse: 1,
    },
    offerings: [
      {
        id: U(4),
        courseId: U(5),
        courseTitle: 'Jogos ao vivo',
        format: 'onsite' as const,
        title: 'Jogos do 5º ano',
        logistics: '',
        lessons: [{ id: U(6), title: 'Aula 1' }],
        version: 1,
        status: 'ativa' as const,
        createdAt: at,
        updatedAt: at,
      },
    ],
    courses: [],
    schedules: [
      {
        id: U(7),
        offeringId: U(4),
        offeringVersion: 1,
        offeringTitle: 'Jogos do 5º ano',
        format: 'onsite' as const,
        classId: U(1),
        conductorUserIds: [U(2)],
        encounters: [
          {
            lessonId: U(6),
            startsAt: '2027-03-10T14:00:00-03:00',
            endsAt: '2027-03-10T15:00:00-03:00',
          },
        ],
        status: 'agendada' as const,
        version: 1,
        previousId: null,
        replacedById: null,
        createdAt: at,
        cancelledAt: null,
        recordingRetentionDays: null,
        materialization: {
          state: 'refused' as const,
          cohortId: null,
          reason: 'Uma das pessoas que conduzem já tem outro compromisso neste horário.',
          excludedProfileIds: [],
          at,
        },
      },
    ],
    help: [],
    ...over,
  }
}

describe('E-9: a área Oficinas do app Escola', () => {
  test('quem conduz, as oficinas e a agenda com o estado da turma em texto', async () => {
    render(<OficinasView data={dados()} />)
    expect(screen.getByText('Educadores: 1 de 2')).toBeTruthy()
    expect(screen.getByText('Professor(a) · Conduzir · Presencial')).toBeTruthy()
    expect(screen.getAllByText('Jogos do 5º ano').length).toBeGreaterThan(0)
    expect(screen.getByText('Não montou')).toBeTruthy()
    expect(
      screen.getByText('Uma das pessoas que conduzem já tem outro compromisso neste horário.'),
    ).toBeTruthy()
    // Sem a turma montada, dá para tentar de novo; o sincronizar chama o BFF e relê a página.
    await act(async () => {
      fireEvent.click(screen.getByText('Tentar de novo'))
    })
    expect(posts.at(-1)?.url).toBe(`/api/escola/oficinas/agendas/${U(7)}/sincronizar`)
    expect(refreshes.length).toBe(1)
  })

  test('sem as Oficinas no contrato, o aviso; o professor não vê quem conduz', () => {
    const semContrato = dados({
      delegations: { delegations: [], limits: null, educatorsInUse: 0 },
    })
    const { unmount } = render(<OficinasView data={semContrato} />)
    expect(screen.getByText('As Oficinas não estão no contrato')).toBeTruthy()
    unmount()
    render(<OficinasView data={dados({ organizes: false, delegations: null, people: null })} />)
    expect(screen.queryByRole('heading', { name: 'Quem conduz' }) === null).toBe(true)
    expect(screen.getByText('Agenda')).toBeTruthy()
  })

  test('com a turma pronta, cada encontro abre a sala de quem conduz', () => {
    const base = dados()
    const [agenda] = base.schedules
    render(
      <OficinasView
        data={{
          ...base,
          schedules: [
            {
              ...agenda,
              materialization: {
                state: 'done' as const,
                cohortId: U(8),
                reason: null,
                excludedProfileIds: [U(9)],
                sessions: [{ lessonId: U(6), sessionId: U(9) }],
                at,
              },
            },
          ] as never,
        }}
      />,
    )
    expect(screen.getByText('Turma pronta')).toBeTruthy()
    expect(screen.getByText('1 aluno ficou de fora: falta a vaga da escola para ele.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Abrir a sala' }).getAttribute('href')).toBe(
      `/oficinas/sala/${U(9)}`,
    )
    expect(screen.queryByText('Tentar de novo') === null).toBe(true)
  })

  test('E-8: a agenda mostra a gravação pedida; o formulário só oferece gravar no online', () => {
    const base = dados()
    const [agenda] = base.schedules
    const [oferta] = base.offerings
    const { unmount } = render(
      <OficinasView
        data={{
          ...base,
          schedules: [{ ...agenda, format: 'classroom', recordingRetentionDays: 30 }] as never,
        }}
      />,
    )
    expect(
      screen.getByText(
        'Gravação pedida: 30 dias para a turma rever. Cada família autoriza no Sistema Zero Família.',
      ),
    ).toBeTruthy()
    // A oficina da agenda é presencial: o formulário não oferece a gravação.
    expect(screen.queryByLabelText('Gravação dos encontros') === null).toBe(true)
    unmount()
    render(
      <OficinasView data={{ ...base, offerings: [{ ...oferta, format: 'classroom' }] as never }} />,
    )
    expect(screen.getByLabelText('Gravação dos encontros')).toBeTruthy()
  })
})

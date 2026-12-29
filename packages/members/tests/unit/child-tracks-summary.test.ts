import { describe, expect, test } from 'bun:test'
import type { LearnerTrackItemView, LearnerTracksView } from '@sistemazero/core/band-tracks'
import {
  childTracksSummary,
  GetGuardianDashboardService,
} from '../../src/application/guardians/get-guardian-dashboard.service'
import type { GuardianDashboardFacts } from '../../src/domain/ports/guardian-dashboard-reader.port'

const item = (id: string, title: string, done: boolean): LearnerTrackItemView => ({
  kind: 'course',
  id,
  slug: id,
  title,
  subtitle: null,
  coverImageUrl: null,
  ageBand: 'explorador',
  done,
  lessons: { done: done ? 3 : 0, total: 3 },
  activity: null,
})

describe('o que o responsável vê das trilhas do filho (U2)', () => {
  test('cada trilha da faixa com o feito e o próximo item; a trilha desafio em números', () => {
    const view: LearnerTracksView = {
      band: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
      official: [
        {
          id: 't1',
          name: 'Criação de Jogos · Explorador',
          objective: '',
          areaSlug: 'criacao-de-jogos',
          ageBand: 'explorador',
          goals: [],
          items: [item('a', 'A Ilha', true), item('b', 'A Chave do Farol', false)],
          done: 1,
          total: 2,
        },
      ],
      challenges: {
        band: 'construtor',
        items: [
          {
            ...item('c', 'Nave', true),
            trackId: 't2',
            trackName: 'Criação de Jogos · Construtor',
            trackAreaSlug: 'criacao-de-jogos',
          },
        ],
      },
      free: [],
      allAges: [],
      review: [],
    }
    expect(childTracksSummary(view)).toEqual({
      band: view.band,
      tracks: {
        state: 'read',
        items: [
          {
            id: 't1',
            name: 'Criação de Jogos · Explorador',
            areaSlug: 'criacao-de-jogos',
            ageBand: 'explorador',
            done: 1,
            total: 2,
            next: 'A Chave do Farol',
          },
        ],
        challenges: { band: 'construtor', done: 1, total: 1 },
      },
    })
  })
})

describe('o resumo do responsável lê as trilhas em melhor esforço (revisão do U2)', () => {
  const PERFIL = '0b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
  const actor = {
    userId: 'a1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
    sessionId: 'b1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
  }
  const VIEW: LearnerTracksView = {
    band: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
    official: [],
    challenges: null,
    free: [],
    allAges: [],
    review: [],
  }
  const facts = (profileId: string): GuardianDashboardFacts => ({
    profileId,
    gamification: null,
    badgesCount: 1,
    coursesInProgress: 0,
    coursesCompleted: 0,
    submissionsCount: 0,
    learningTopics: [],
    skills: { week: [], month: [], highlight: null },
    limits: { skills: false, topics: false },
    week: {
      xpEarned: 0,
      lessonsCompleted: 0,
      quizzesPassed: 0,
      badgesUnlocked: 0,
      submissionsSubmitted: 0,
    },
  })
  function service(
    forChild: (profileId: string, options: { signal?: AbortSignal }) => Promise<LearnerTracksView>,
    options: { allowed?: boolean; order?: string[] } = {},
  ) {
    const now = new Date('2026-12-07T15:00:00Z')
    const warnings: string[] = []
    const dashboard = new GetGuardianDashboardService({
      clock: () => now,
      authority: {
        async authorize(request) {
          options.order?.push('authorize')
          const allowed = options.allowed ?? true
          return {
            ...request,
            allowed,
            authorizationVersion: allowed ? 1 : null,
            // A janela curta: o orçamento das trilhas é metade dela, menos a folga.
            validUntil: new Date(now.getTime() + 400).toISOString(),
          }
        },
      },
      reader: { read: async (authorization) => facts(authorization.profileId) },
      tracks: {
        forChild: (profileId, opts) => {
          options.order?.push('tracks')
          return forChild(profileId, opts)
        },
      },
      logger: { warn: (event) => warnings.push(event) },
    })
    return { dashboard, warnings }
  }

  test('lidas a tempo: a faixa e as trilhas no resumo', async () => {
    const { dashboard } = service(async () => VIEW)
    const value = await dashboard.execute(actor, PERFIL)
    expect(value.band.band).toBe('explorador')
    expect(value.tracks).toEqual({ state: 'read', items: [], challenges: null })
  })

  test('lentas demais: o resumo sai com as trilhas indisponíveis e o prazo corta a faixa', async () => {
    let aborted = false
    const { dashboard, warnings } = service(
      (_profileId, { signal }) =>
        new Promise<LearnerTracksView>(() => {
          signal?.addEventListener('abort', () => {
            aborted = true
          })
        }),
    )
    const value = await dashboard.execute(actor, PERFIL)
    expect(value.tracks).toEqual({ state: 'unavailable' })
    expect(value.band).toEqual({ band: null, source: 'none', classEndsOn: null, stale: true })
    expect(value.counts.badges).toBe(1)
    expect(aborted).toBe(true)
    expect(warnings).toEqual(['members.guardian_dashboard.tracks_expired'])
  })

  test('com falha: o resumo sai com as trilhas indisponíveis, sem derrubar o resto', async () => {
    const { dashboard, warnings } = service(async () => {
      throw new Error('banco fora')
    })
    const value = await dashboard.execute(actor, PERFIL)
    expect(value.tracks).toEqual({ state: 'unavailable' })
    expect(value.week.xpEarned).toBe(0)
    expect(warnings).toEqual(['members.guardian_dashboard.tracks_unavailable'])
  })

  test('a leitura das trilhas só começa depois da autorização, e nunca sem ela', async () => {
    const order: string[] = []
    await service(async () => VIEW, { order }).dashboard.execute(actor, PERFIL)
    expect(order).toEqual(['authorize', 'tracks'])
    const denied: string[] = []
    const refused = await service(async () => VIEW, { allowed: false, order: denied })
      .dashboard.execute(actor, PERFIL)
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(refused).toBeInstanceOf(Error)
    expect(denied).toEqual(['authorize'])
  })
})

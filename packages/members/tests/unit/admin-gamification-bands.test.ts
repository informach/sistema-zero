import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AgeBand, LearnerAgeBandView } from '@sistemazero/core/age-bands'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import {
  AdminBandScoreboardService,
  type BandScoreboardQuery,
  type BandScoreboardRow,
} from '../../src/application/gamification/admin-band-scoreboard.service'
import {
  AdminLearnerScorecardService,
  scorecardTracks,
} from '../../src/application/gamification/admin-learner-scorecard.service'
import { ContentNotFoundError } from '../../src/domain/course/course.errors'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { adminGamificationBandsRoutes } from '../../src/interfaces/http/routes/admin-gamification-bands.routes'
import {
  InMemoryCourseRepository,
  InMemoryEntitlementRepository,
  InMemoryGamificationRepository,
} from '../fakes/in-memory'
import { grantLifetime, seedSampleCourse } from '../helpers'

/**
 * Trilhas por faixa (U4): as leituras da equipe sobre o XP e a liga por faixa ("XP e liga" e a
 * ficha da criança). O SQL do placar tem a prova própria em `tests/db/admin-band-scoreboard.test.ts`.
 */
const TOKEN = 'internal-token-16-chars!!'
const NOW = new Date('2026-12-07T15:00:00.000Z') // segunda-feira em São Paulo
const ADMIN = {
  'x-internal-token': TOKEN,
  'x-auth-user-id': randomUUID(),
  'x-auth-user-role': 'staff',
  'x-auth-user-status': 'active',
}

function routesApp(overrides: Partial<Parameters<typeof adminGamificationBandsRoutes>[0]> = {}) {
  const calls: unknown[] = []
  const app = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = mapped.status
      return mapped.body
    })
    .use(
      adminGamificationBandsRoutes({
        internalToken: TOKEN,
        requireAdminEnabled: true,
        scoreboard: {
          execute: async (input) => {
            calls.push({ scoreboard: input })
            return { ok: 'scoreboard' } as never
          },
        },
        scorecard: {
          execute: async (profileId) => {
            calls.push({ scorecard: profileId })
            if (profileId === MISSING)
              throw new ContentNotFoundError('Não encontramos esta criança.')
            return { ok: 'scorecard' } as never
          },
        },
        ...overrides,
      }),
    )
  const get = (path: string, headers: Record<string, string> = ADMIN) =>
    app.handle(new Request(`http://members.test${path}`, { headers }))
  const send = (method: string, path: string) =>
    app.handle(new Request(`http://members.test${path}`, { method, headers: ADMIN }))
  return { calls, get, send }
}
const MISSING = '99999999-9999-4999-8999-999999999999'

describe('rotas da equipe: placar da faixa e ficha da criança', () => {
  test('só a equipe, com o token interno, só GET; os parâmetros chegam ao serviço', async () => {
    const { calls, get, send } = routesApp()
    const board = '/members/admin/gamification/band-scoreboard?band=explorador'
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      expect((await send(method, board)).status).toBe(404)
      expect((await send(method, `/members/admin/learner-scorecards/${randomUUID()}`)).status).toBe(
        404,
      )
    }
    expect(
      (await get(board, { ...ADMIN, 'x-internal-token': 'outro-token-qualquer-16' })).status,
    ).toBe(401)
    expect((await get(board, { ...ADMIN, 'x-auth-user-role': 'member' })).status).toBe(403)
    expect((await get(board, { ...ADMIN, 'x-auth-user-status': 'blocked' })).status).toBe(403)
    expect(calls).toEqual([])

    const ok = await get(board)
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    await get(
      '/members/admin/gamification/band-scoreboard?band=faisca&period=week&limit=100&offset=200',
    )
    expect(calls).toEqual([
      { scoreboard: { band: 'explorador', period: 'month', limit: 50, offset: 0 } },
      { scoreboard: { band: 'faisca', period: 'week', limit: 100, offset: 200 } },
    ])
  })

  test('faixa, período e limite fora do contrato são recusados antes do serviço', async () => {
    const { calls, get } = routesApp()
    for (const query of [
      '',
      '?band=jornada',
      '?band=explorador&period=year',
      '?band=explorador&limit=101',
      '?band=explorador&limit=0',
      '?band=explorador&limit=1.5',
      '?band=explorador&offset=2.7',
    ]) {
      const res = await get(`/members/admin/gamification/band-scoreboard${query}`)
      expect(res.status === 400 || res.status === 422).toBe(true)
    }
    expect(calls).toEqual([])
  })

  test('a ficha pede um perfil (uuid) e responde 404 quando a criança não existe', async () => {
    const { calls, get } = routesApp()
    const profileId = randomUUID()
    expect((await get(`/members/admin/learner-scorecards/${profileId}`)).status).toBe(200)
    expect((await get('/members/admin/learner-scorecards/nao-e-uuid')).status).not.toBe(200)
    expect((await get(`/members/admin/learner-scorecards/${MISSING}`)).status).toBe(404)
    expect(
      (
        await get(`/members/admin/learner-scorecards/${profileId}`, {
          ...ADMIN,
          'x-auth-user-role': 'member',
        })
      ).status,
    ).toBe(403)
    expect(calls).toEqual([{ scorecard: profileId }, { scorecard: MISSING }])
  })
})

describe('AdminBandScoreboardService', () => {
  const row = (patch: Partial<BandScoreboardRow>): BandScoreboardRow => ({
    profileId: randomUUID(),
    accountId: randomUUID(),
    position: null,
    periodXp: 0,
    totalXp: 0,
    parentChoice: null,
    rankingDefault: true,
    shown: true,
    division: null,
    lastActivityDate: null,
    ...patch,
  })

  test('o mês e a semana civis de São Paulo, a semana da liga e o motivo de quem está fora', async () => {
    const queries: BandScoreboardQuery[] = []
    const rows = [
      row({ position: 1, periodXp: 1320, totalXp: 9410, division: 'diamante' }),
      row({ position: null, periodXp: 0, totalXp: 50, parentChoice: true }),
      // Fora do ranking: a posição e a divisão nunca saem, mesmo que o leitor as traga.
      row({ shown: false, parentChoice: false, position: 3, periodXp: 810, division: 'ouro' }),
      // A Faísca de 5 anos numa turma Explorador: o padrão pela idade a deixa fora.
      row({ shown: false, parentChoice: null, rankingDefault: false, periodXp: 40 }),
    ]
    const counts = {
      inBand: 4,
      shown: 2,
      hiddenByFamily: 1,
      hiddenByBandDefault: 1,
      inLeague: 1,
      leagueDivisions: 1,
    }
    const service = new AdminBandScoreboardService({
      clock: () => NOW,
      reader: {
        scoreboard: async (query) => {
          queries.push(query)
          return { rows, counts }
        },
      },
    })
    const month = await service.execute({
      band: 'explorador',
      period: 'month',
      limit: 20,
      offset: 0,
    })
    expect(month.period).toEqual({
      kind: 'month',
      key: 'm:2026-12',
      from: '2026-12-01T03:00:00.000Z',
      to: '2027-01-01T03:00:00.000Z',
    })
    expect([month.weekKey, month.total]).toEqual(['w:2026-12-07', 4])
    expect(month.items.map((item) => [item.position, item.division, item.ranking.state])).toEqual([
      [1, 'diamante', 'shown'],
      [null, null, 'shown'],
      [null, null, 'hidden_by_family'],
      [null, null, 'hidden_by_band_default'],
    ])
    expect(month.items.map((item) => item.rankingChosenByFamily)).toEqual([
      false,
      true,
      true,
      false,
    ])
    // O padrão é por criança (a faixa da idade), não da faixa do placar.
    expect(month.items.map((item) => item.rankingDefault)).toEqual([true, true, true, false])

    const week = await service.execute({ band: 'faisca', period: 'week', limit: 5, offset: 10 })
    expect(week.period).toMatchObject({
      kind: 'week',
      key: 'w:2026-12-07',
      from: '2026-12-07T03:00:00.000Z',
      to: '2026-12-14T03:00:00.000Z',
    })
    expect(
      queries.map((query) => [query.band, query.kind, query.weekKey, query.limit, query.offset]),
    ).toEqual([
      ['explorador', 'month', 'w:2026-12-07', 20, 0],
      ['faisca', 'week', 'w:2026-12-07', 5, 10],
    ])
  })
})

describe('AdminLearnerScorecardService', () => {
  const trackView = (patch: Partial<LearnerTrackView>): LearnerTrackView => ({
    id: randomUUID(),
    name: 'Criação de Jogos',
    objective: '',
    areaSlug: 'criacao-de-jogos',
    ageBand: 'explorador',
    goals: [],
    items: [],
    done: 0,
    total: 0,
    ...patch,
  })
  const challengeItem = (trackId: string, done: boolean) => ({
    kind: 'course' as const,
    id: randomUUID(),
    slug: 'curso',
    title: 'Curso',
    subtitle: null,
    coverImageUrl: null,
    ageBand: 'construtor' as AgeBand,
    done,
    lessons: null,
    activity: null,
    trackId,
    trackName: 'Criação de Jogos',
    trackAreaSlug: 'criacao-de-jogos',
  })
  const bandView = (band: AgeBand | null, stale = false): LearnerAgeBandView => ({
    band,
    source: band ? 'age' : 'none',
    classEndsOn: null,
    stale,
  })

  function setup(options: {
    band: AgeBand | null
    /** A faixa pela idade; sem dizer, a mesma da faixa (origem `age`). */
    ageBand?: AgeBand | null
    stale?: boolean
    ranking?: boolean | null
    exists?: boolean
    tracks?: LearnerTracksView | Error
  }) {
    const entitlements = new InMemoryEntitlementRepository()
    const courses = new InMemoryCourseRepository()
    const controls = new Map<string, { ranking: boolean | null }>()
    const gamification = new InMemoryGamificationRepository({
      entitlements,
      courses,
      parentControls: { rows: controls },
    })
    const course = seedSampleCourse(courses, 'curso-kids', 'published', 'kids')
    const people = ['theo', 'ana', 'bia'].map(() => ({
      account: randomUUID(),
      profile: randomUUID(),
    }))
    for (const person of people) {
      grantLifetime(entitlements, { userId: person.account, courseRef: course.slug })
      gamification.learnerBands.set(person.profile, options.band)
      if (options.ageBand !== undefined)
        gamification.learnerAgeBands.set(person.profile, options.ageBand)
    }
    const theo = people[0]!
    if (options.ranking !== undefined) controls.set(theo.profile, { ranking: options.ranking })
    const warnings: string[] = []
    const service = new AdminLearnerScorecardService({
      directory: { learnerExists: async () => options.exists ?? true },
      gamification,
      parentControls: {
        forChild: async (id) => ({ ranking: controls.get(id)?.ranking ?? null }),
      },
      bands: {
        readings: async (ids) =>
          new Map(
            ids.map((id) => [
              id.toLowerCase(),
              {
                view: bandView(options.band, options.stale),
                ageBand: options.ageBand === undefined ? options.band : options.ageBand,
              },
            ]),
          ),
      },
      tracks: {
        forChild: async () => {
          if (options.tracks instanceof Error) throw options.tracks
          return (
            options.tracks ?? {
              band: bandView(options.band),
              official: [],
              challenges: null,
              free: [],
              allAges: [],
              review: [],
            }
          )
        },
      },
      clock: () => NOW,
      logger: { warn: (event) => warnings.push(event) },
    })
    const award = (who: { profile: string; account: string }, amount: number, at = NOW) =>
      gamification.award({
        userId: who.profile,
        accountId: who.account,
        audience: 'kids',
        events: [{ sourceType: 'lesson_complete', sourceId: randomUUID(), amount, coins: 0 }],
        today: at.toISOString().slice(0, 10),
        now: at,
        privileged: false,
      })
    return { service, gamification, people, theo, award, warnings }
  }

  test('XP do mês, ranking do mês na faixa, liga da semana, trilhas e conquistas', async () => {
    const reviewId = randomUUID()
    const challengeTrack = randomUUID()
    const tracks: LearnerTracksView = {
      band: bandView('explorador'),
      review: [trackView({ id: reviewId, name: 'Arte', ageBand: 'faisca', done: 4, total: 4 })],
      official: [trackView({ name: 'Criação de Jogos', done: 3, total: 8 })],
      free: [trackView({ name: 'Cursos da Jornada', ageBand: null, done: 0, total: 2 })],
      challenges: {
        band: 'construtor',
        items: [challengeItem(challengeTrack, true), challengeItem(challengeTrack, false)],
      },
      allAges: [],
    }
    const { service, gamification, people, theo, award } = setup({ band: 'explorador', tracks })
    const [, ana, bia] = people
    await award(theo, 4000, new Date('2026-11-20T15:00:00.000Z')) // mês passado: só no total
    await award(theo, 690)
    await award(ana!, 1320)
    await award(bia!, 300)
    for (const who of people)
      await gamification.createLeagueMembership(
        who.profile,
        who.account,
        'kids',
        'w:2026-12-07',
        'ouro',
        NOW,
        'explorador',
      )
    gamification.badges.push(
      {
        userId: theo.profile,
        audience: 'kids',
        badgeSlug: 'first-lesson',
        unlockedAt: new Date('2026-10-01T00:00:00Z'),
      },
      {
        userId: theo.profile,
        audience: 'kids',
        badgeSlug: 'went-beyond',
        unlockedAt: new Date('2026-12-05T00:00:00Z'),
      },
    )

    const card = await service.execute(theo.profile.toUpperCase())
    expect(card.profileId).toBe(theo.profile)
    expect(card.xp).toEqual({ total: 4690, month: 690, monthKey: 'm:2026-12' })
    expect(card.ranking).toEqual({
      bandKnown: true,
      choice: null,
      bandDefault: true,
      shown: true,
      position: 2,
      participants: 3,
    })
    expect(card.league).toEqual({
      state: 'member',
      weekKey: 'w:2026-12-07',
      division: 'ouro',
      position: 2,
      cohortSize: 3,
    })
    expect(card.tracks).toEqual({
      state: 'read',
      items: [
        { id: reviewId, name: 'Arte', section: 'review', ageBand: 'faisca', done: 4, total: 4 },
        expect.objectContaining({ section: 'official', done: 3, total: 8 }),
        expect.objectContaining({ section: 'free', ageBand: null, done: 0, total: 2 }),
        {
          id: challengeTrack,
          name: 'Criação de Jogos',
          section: 'challenge',
          ageBand: 'construtor',
          done: 1,
          total: 2,
        },
      ],
    })
    // As conquistas das oficinas ao vivo só contam depois de ganhas (como no `/gamification/me`).
    expect(card.badges.unlocked).toBe(2)
    expect(card.badges.total).toBeGreaterThan(30)
    expect(card.badges.recent.map((badge) => badge.slug)).toEqual(['went-beyond', 'first-lesson'])
  })

  test('a família desligou: sem posição e fora da liga, mas o XP continua', async () => {
    const { service, gamification, theo, award } = setup({ band: 'inventor', ranking: false })
    await award(theo, 120)
    await gamification.createLeagueMembership(
      theo.profile,
      theo.account,
      'kids',
      'w:2026-12-07',
      'prata',
      NOW,
      'inventor',
    )
    const card = await service.execute(theo.profile)
    expect(card.xp.month).toBe(120)
    expect(card.ranking).toMatchObject({
      choice: false,
      bandDefault: true,
      shown: false,
      position: null,
    })
    expect(card.league).toEqual({ state: 'outside_ranking', weekKey: 'w:2026-12-07' })
  })

  test('a Faísca sem escolha fica fora pelo padrão; ainda sem liga na semana', async () => {
    const { service, theo, award } = setup({ band: 'faisca' })
    await award(theo, 50)
    const faisca = await service.execute(theo.profile)
    expect(faisca.ranking).toMatchObject({ choice: null, bandDefault: false, shown: false })
    expect(faisca.league.state).toBe('outside_ranking')

    const ligada = setup({ band: 'explorador' })
    await ligada.award(ligada.theo, 50)
    expect((await ligada.service.execute(ligada.theo.profile)).league).toEqual({
      state: 'not_joined',
      weekKey: 'w:2026-12-07',
    })
  })

  test('a Faísca de 5 anos numa turma Explorador: fora pelo padrão da idade, sem escolha', async () => {
    const { service, theo, award } = setup({ band: 'explorador', ageBand: 'faisca' })
    await award(theo, 50)
    const card = await service.execute(theo.profile)
    expect(card.ranking).toMatchObject({ choice: null, bandDefault: false, shown: false })
    expect(card.league.state).toBe('outside_ranking')
    // Sem idade conhecida (sem data de nascimento), também fora.
    const semIdade = setup({ band: 'explorador', ageBand: null })
    expect((await semIdade.service.execute(semIdade.theo.profile)).ranking).toMatchObject({
      bandDefault: false,
      shown: false,
    })
    // A família liga: aparece no ranking da faixa da turma.
    const ligada = setup({ band: 'explorador', ageBand: 'faisca', ranking: true })
    await ligada.award(ligada.theo, 50)
    expect((await ligada.service.execute(ligada.theo.profile)).ranking).toMatchObject({
      choice: true,
      shown: true,
      position: 1,
    })
  })

  test('faixa desconhecida por falha: não afirma o padrão nem a posição', async () => {
    const { service, theo, award } = setup({ band: null, stale: true })
    await award(theo, 50)
    const card = await service.execute(theo.profile)
    expect(card.ageBand.stale).toBe(true)
    expect(card.ranking).toMatchObject({ bandKnown: false, position: null, participants: 0 })
  })

  test('trilhas indisponíveis não derrubam a ficha; criança que não existe é 404', async () => {
    const { service, theo, warnings } = setup({ band: 'explorador', tracks: new Error('fora') })
    const card = await service.execute(theo.profile)
    expect(card.tracks).toEqual({ state: 'unavailable' })
    expect(card.xp).toEqual({ total: 0, month: 0, monthKey: 'm:2026-12' })
    expect(warnings).toEqual(['members.admin_scorecard.tracks_unavailable'])

    const missing = setup({ band: 'explorador', exists: false })
    await expect(missing.service.execute(missing.theo.profile)).rejects.toBeInstanceOf(
      ContentNotFoundError,
    )
  })

  test('scorecardTracks agrupa os desafios pela trilha de onde vêm', () => {
    const a = randomUUID()
    const b = randomUUID()
    const items = scorecardTracks({
      band: bandView('explorador'),
      review: [],
      official: [],
      free: [],
      allAges: [],
      challenges: {
        band: 'construtor',
        items: [challengeItem(a, true), challengeItem(b, false), challengeItem(a, true)],
      },
    })
    expect(items.map((item) => [item.id, item.done, item.total])).toEqual([
      [a, 2, 2],
      [b, 0, 1],
    ])
  })
})

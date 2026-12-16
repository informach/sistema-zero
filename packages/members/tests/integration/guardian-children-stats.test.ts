import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { parentDashboardFixture } from '../../../core/tests/fixtures/parent-dashboard'
import { GetGuardianChildrenStatsService } from '../../src/application/children-stats/get-guardian-children-stats.service'
import { GetGuardianDashboardService } from '../../src/application/guardians/get-guardian-dashboard.service'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { ParentAuthorityUnavailableError } from '../../src/domain/parent-controls/errors'
import type { GuardianDashboardFacts } from '../../src/domain/ports/guardian-dashboard-reader.port'
import { buildApp } from '../helpers'

const COURSE_ID = '6f1c7a3e-2b4d-4e8f-9a1b-3c5d7e9f0a12'

/** Trilhas por faixa (U2): as trilhas do filho no resumo (aqui, sem trilha na faixa). */
const CHILD_TRACKS = {
  band: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
  official: [],
  challenges: null,
  free: [],
  allAges: [],
  review: [],
} satisfies LearnerTracksView

const token = 'guardian-children-stats-test-token'
const actor = { userId: randomUUID(), sessionId: randomUUID() }
const headers = {
  'x-internal-token': token,
  'x-auth-user-id': actor.userId,
  'x-auth-user-status': 'active',
  'x-auth-regular-session-id': actor.sessionId,
}

test('rota antiga sem fonte parental atual é indisponível, nunca financeiro vazio autorizado', async () => {
  const ctx = buildApp({ internalToken: token })
  const response = await ctx.app.handle(
    new Request(
      `http://members.test/members/parents/children-stats?audience=kids&profileIds=${randomUUID()}`,
      { headers },
    ),
  )
  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({
    error: {
      code: 'PARENT_AUTHORITY_UNAVAILABLE',
      message: 'Não foi possível conferir a autorização do responsável. Tente novamente.',
    },
  })
})

// Serviços reais; somente Auth e os fatos SQL são dublês explícitos nesta unidade.
function fixture(pendingId?: string, error = new LearningSubjectClassificationRequiredError()) {
  let now = new Date('2026-12-03T15:00:00Z')
  let allowed = true
  let afterRead = () => {}
  const calls: unknown[] = []
  const service = new GetGuardianChildrenStatsService(
    new GetGuardianDashboardService({
      clock: () => now,
      authority: {
        async authorize(request) {
          calls.push(request)
          return {
            ...request,
            allowed,
            authorizationVersion: allowed ? 7 : null,
            validUntil: new Date(now.getTime() + 2000).toISOString(),
          }
        },
      },
      tracks: { forChild: async () => CHILD_TRACKS },
      reader: {
        async read(authorization): Promise<GuardianDashboardFacts> {
          afterRead()
          if (authorization.profileId === pendingId) throw error
          return {
            profileId: authorization.profileId,
            gamification: null,
            badgesCount: 3,
            coursesInProgress: 2,
            coursesCompleted: 1,
            courses: [
              {
                courseId: COURSE_ID,
                title: 'A Chave do Farol',
                currentLesson: 3,
                totalLessons: 5,
                completedLessons: 2,
              },
            ],
            submissionsCount: 4,
            learningTopics: [],
            skills: { week: [], month: [], highlight: null },
            limits: { skills: false, topics: false },
            week: {
              xpEarned: 12,
              lessonsCompleted: 2,
              quizzesPassed: 0,
              badgesUnlocked: 1,
              submissionsSubmitted: 1,
            },
          }
        },
      },
    }),
  )
  const ctx = buildApp({ internalToken: token, guardianChildrenStats: service })
  return {
    calls,
    service,
    deny: () => {
      allowed = false
    },
    expireWhileReading: () => {
      afterRead = () => {
        now = new Date(now.getTime() + 2000)
      }
    },
    read: (ids = actor.userId, patch: Record<string, string> = {}, audience = 'kids') =>
      ctx.app.handle(
        new Request(
          `http://members.test/members/parents/children-stats?audience=${audience}&profileIds=${ids}`,
          { headers: { ...headers, ...patch } },
        ),
      ),
  }
}

test('B lê perfil com UUID igual ao adulto sem usar conta compradora ou inventar XP', async () => {
  const ctx = fixture(),
    response = await ctx.read()
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  const body = await response.json()
  expect(body.children).toHaveLength(1)
  expect(body.children[0]).toMatchObject({
    profileId: actor.userId,
    gamification: { state: 'not_recorded' },
    counts: { badges: 3, submissions: 4 },
    // Mesa da família: o curso em andamento vai inteiro (título, aula atual e total).
    courses: [
      {
        courseId: COURSE_ID,
        title: 'A Chave do Farol',
        currentLesson: 3,
        totalLessons: 5,
        completedLessons: 2,
      },
    ],
  })
  expect(body.children[0].xp).toBeUndefined()
  expect(ctx.calls).toEqual([{ actor, profileId: actor.userId, permission: 'read_progress' }])
  ctx.deny()
  const refused = await ctx.read()
  expect(refused.status).toBe(404)
  expect((await refused.json()).children).toBeUndefined()
})

test('janela original vencida durante leitura não retorna resumo nem renova autorização', async () => {
  const ctx = fixture()
  ctx.expireWhileReading()
  const response = await ctx.read()
  expect(response.status).toBe(503)
  expect((await response.json()).children).toBeUndefined()
  expect(ctx.calls).toHaveLength(1)
})

test('sessão infantil, híbrida, suporte e repetição não alcançam fonte parental', async () => {
  const patches: Record<string, string>[] = [
    { 'x-auth-kids-context': 'student' },
    { 'x-auth-account-id': randomUUID() },
    { 'x-auth-impersonator-id': randomUUID() },
    { 'x-auth-kids-session-id': '' },
  ]
  for (const patch of patches) {
    const ctx = fixture()
    expect((await ctx.read(actor.userId, patch)).status).toBeGreaterThanOrEqual(400)
    expect(ctx.calls).toHaveLength(0)
  }
  const ctx = fixture()
  expect((await ctx.read(`${actor.userId},${actor.userId}`)).status).toBe(400)
  // A área adulta é recusada pela própria rota (o acompanhamento parental é só do público infantil).
  expect((await ctx.read(actor.userId, {}, 'adult')).status).toBe(400)
  expect((await ctx.read(`${actor.userId},wrong`)).status).toBe(400)
  expect(ctx.calls).toHaveLength(0)
})

test('batch conserva janela do primeiro perfil enquanto espera o segundo, sem recorte parcial', async () => {
  let now = 0
  const first = randomUUID(),
    second = randomUUID()
  const called: string[] = []
  const service = new GetGuardianChildrenStatsService({
    async prepare(received, id) {
      expect(received).toEqual(actor)
      called.push(id)
      if (id === second) now = 2000
      return {
        value: parentDashboardFixture(id),
        assertCurrent() {
          if (now >= 2000) throw new ParentAuthorityUnavailableError()
          return now
        },
      }
    },
  })
  let error: unknown
  try {
    await service.execute(actor, [first, second])
  } catch (caught) {
    error = caught
  }
  expect(error).toBeInstanceOf(ParentAuthorityUnavailableError)
  expect(called).toEqual([first, second])
})

test('perfil sem classificação não oculta o progresso autorizado do irmão', async () => {
  const pending = randomUUID()
  const ctx = fixture(pending)
  const result = await ctx.read(`${pending},${actor.userId}`)
  expect(result.status).toBe(200)
  const body = await result.json()
  expect(body.pendingProfileIds).toEqual([pending])
  expect(body.children).toHaveLength(1)
  expect(body.children[0].profileId).toBe(actor.userId)
  expect(ctx.calls).toHaveLength(2)
  expect((await ctx.read(pending)).status).toBe(409)
  ctx.expireWhileReading()
  expect((await ctx.read(`${pending},${actor.userId}`)).status).toBe(503)
})

test('conflito de identidade não é preparação de um novo perfil', async () => {
  const id = randomUUID()
  const ctx = fixture(
    id,
    new LearningSubjectClassificationRequiredError('reward_namespace_conflict'),
  )
  const result = await ctx.read(`${actor.userId},${id}`)
  expect(result.status).toBe(409)
  expect((await result.json()).children).toBeUndefined()
})

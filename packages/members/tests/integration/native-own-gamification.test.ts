import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CurrentLearningActorUnavailableError } from '@sistemazero/core/learning-identity/current-actor'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { CurrentLearningActorAuthority } from '../../src/domain/ports/current-learning-actor-authority.port'
import { buildApp, seedSampleCourse } from '../helpers'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

const profile = randomUUID(),
  creator = randomUUID(),
  authorizer = randomUUID(),
  familyId = randomUUID(),
  time = () => new Date('2026-06-02T12:00:00.000Z'),
  studyHeaders = {
    'x-auth-user-id': profile,
    'x-auth-account-id': authorizer,
    'x-auth-kids-context': 'student',
    'x-auth-kids-session-id': randomUUID(),
    'content-type': 'application/json',
    [SESSION_EXPIRATION_HEADER]: '2026-06-02T13:00:00.000Z',
  }
const actual = (role: 'customer' | 'admin' = 'customer'): CurrentLearningActorAuthority => ({
  resolve: async (actor) =>
    currentLearningActorFixture(
      actor.kind === 'learner_profile'
        ? {
            kind: 'learner_profile',
            profileId: actor.actor.profileId,
            creatorAccountSnapshotId: creator,
            authorizerAccountId: actor.actor.userId,
            familyId,
            financialOriginAccountId: null,
            clock: time,
            deliveryActor: actor,
            authCreatedAtUTC6: '2026-01-01T00:00:00.123456Z',
          }
        : {
            kind: 'adult_account',
            accountId: actor.accountId,
            role,
            clock: time,
            deliveryActor: actor,
            authCreatedAtUTC6: '2026-01-01T00:00:00.654321Z',
          },
    ),
})

test('contexto privado tem rota própria, sem XP, celebração ou escolha da idade por query', async () => {
  const h = buildApp({ ownGamificationAuthority: actual() })
  const response = await h.app.handle(
    new Request('http://localhost/members/kids/platform-context?ageBand=realizador', {
      headers: studyHeaders,
    }),
  )
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toEqual({ presentationBand: null, state: 'unavailable' })
  const denied = await h.app.handle(
    new Request('http://localhost/members/kids/platform-context', {
      headers: { ...studyHeaders, 'x-auth-kids-context': 'parent' },
    }),
  )
  expect(denied.status).toBe(403)
})

test('G3 me usa A na Jornada/fatos quando Study atual é de B distinto, sem depender de compra de B', async () => {
  const profileId = randomUUID(),
    creator = randomUUID(),
    authorizer = randomUUID(),
    context = buildApp()
  context.kidsJourneySnapshots.owners.set(profileId, creator)
  await context.gamification.award({
    userId: profileId,
    accountId: creator,
    audience: 'kids',
    events: [{ sourceType: 'lesson_complete', sourceId: randomUUID(), amount: 10 }],
    today: '2026-06-02',
    now: new Date('2026-06-02T12:00:00.000Z'),
    privileged: false,
  })
  const response = await context.app.handle(
    new Request('http://localhost/members/gamification/me?audience=kids', {
      headers: {
        'x-auth-user-id': profileId,
        'x-auth-account-id': authorizer,
        'x-auth-kids-context': 'student',
      },
    }),
  )
  expect(response.status).toBe(200)
  const body = await response.json()
  expect(body).toMatchObject({ xp: 10 })
  expect(body).not.toHaveProperty('kidsJourney')
})

test('Study não escolhe adulto nos quatro caminhos com audience e não alcança a fonte', async () => {
  let calls = 0
  const { app } = buildApp({
    ownGamificationAuthority: {
      resolve: async () => {
        calls++
        throw new Error('Não deve chamar fonte.')
      },
    },
  })
  for (const [method, path, body] of [
    ['GET', '/gamification/me', undefined],
    ['GET', '/gamification/missions/me', undefined],
    ['POST', '/gamification/missions/daily-aula/claim', undefined],
    ['PUT', '/gamification/vacation', { from: null, to: null }],
  ] as const) {
    const response = await app.handle(
      new Request(`http://localhost/members${path}?audience=adult`, {
        method,
        headers: studyHeaders,
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
    )
    expect(response.status).toBe(403)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect(calls).toBe(0)
})

test('sessão parental, suporte e SID ausente são recusados; falta de identidade conserva401', async () => {
  const { app } = buildApp(),
    path = 'http://localhost/members/gamification/me'
  for (const headers of [
    { ...studyHeaders, 'x-auth-kids-context': 'parent' },
    { ...studyHeaders, 'x-auth-kids-context': 'desktop' },
    { ...studyHeaders, 'x-auth-impersonator-id': randomUUID() },
    { ...studyHeaders, 'x-auth-kids-session-id': '' },
  ])
    expect((await app.handle(new Request(path, { headers }))).status).toBe(403)
  expect((await app.handle(new Request(path))).status).toBe(401)
})

test('negação e queda atuais propagam aos caminhos nativos, sem fallback legado', async () => {
  for (const [error, status] of [
    [new AccessDeniedError(), 403],
    [new LearningIdentityUnavailableError(), 503],
  ] as const) {
    const { app } = buildApp({
      ownGamificationAuthority: {
        resolve: async () => {
          throw error
        },
      },
    })
    for (const [method, path, body] of [
      ['GET', '/gamification/me', undefined],
      ['GET', '/studio/unlocks?source=course', undefined],
      ['GET', '/studio/unlocks', undefined],
      ['GET', '/gamification/missions/me', undefined],
      ['POST', '/gamification/missions/daily-aula/claim', undefined],
      ['PUT', '/gamification/vacation', { from: null, to: null }],
      ['POST', `/courses/curso/units/${randomUUID()}/chest/claim`, undefined],
    ] as const)
      expect(
        (
          await app.handle(
            new Request(`http://localhost/members${path}`, {
              method,
              headers: studyHeaders,
              ...(body ? { body: JSON.stringify(body) } : {}),
            }),
          )
        ).status,
      ).toBe(status)
  }
})

test('regular na vitrine Kids continua adulto; papel atual decide moedas virtuais, sem copiar XP infantil', async () => {
  const userId = randomUUID(),
    h = buildApp({ ownGamificationAuthority: actual() }),
    headers = {
      'x-auth-user-id': userId,
      'x-auth-user-role': 'admin',
      'x-auth-regular-session-id': randomUUID(),
      [SESSION_EXPIRATION_HEADER]: '2026-06-02T13:00:00.000Z',
    }
  for (const [audience, amount] of [
    ['kids', 90],
    ['adult', 10],
  ] as const)
    await h.gamification.award({
      userId,
      accountId: userId,
      audience,
      events: [{ sourceType: 'lesson_complete', sourceId: randomUUID(), amount }],
      today: '2026-06-02',
      now: time(),
      privileged: false,
    })
  const response = await h.app.handle(
      new Request('http://localhost/members/gamification/me?audience=kids', { headers }),
    ),
    body = await response.json()
  expect(response.status).toBe(200)
  expect(body).toMatchObject({ xp: 10, coins: { balance: 0 } })
  expect(body.coins.unlimited).toBeUndefined()
  expect(body.kidsJourney).toBeUndefined()
})

test('ranking ordinário tem indisponibilidade explícita; equipe real não transforma preview em prêmio de baú', async () => {
  const h = buildApp({ ownGamificationAuthority: actual() })
  // O perfil Kids admitido (o registro do members).
  h.kidsJourneySnapshots.owners.set(profile, creator)
  const ordinary = await h.app.handle(
    new Request('http://localhost/members/gamification/me?audience=kids&ranking=true', {
      headers: studyHeaders,
    }),
  )
  expect(ordinary.status).toBe(200)
  const ordinaryBody = await ordinary.json()
  expect(ordinaryBody.rankingUnavailable).toBe(true)
  expect(ordinaryBody.ranking).toBeUndefined()
  const staff = buildApp({ ownGamificationAuthority: actual('admin') }),
    sample = seedSampleCourse(staff.courses, 'preview-qa', 'published', 'kids'),
    headers = {
      'x-auth-user-id': randomUUID(),
      'x-auth-user-role': 'customer',
      'x-auth-regular-session-id': randomUUID(),
      [SESSION_EXPIRATION_HEADER]: '2026-06-02T13:00:00.000Z',
    }
  const me = await staff.app.handle(
    new Request('http://localhost/members/gamification/me?audience=kids&ranking=true', { headers }),
  )
  expect(me.status).toBe(200)
  expect((await me.json()).coins.unlimited).toBeUndefined()
  const chest = await staff.app.handle(
    new Request(
      `http://localhost/members/courses/${sample.slug}/units/${sample.moduleId}/chest/claim`,
      { method: 'POST', headers },
    ),
  )
  expect(chest.status).toBe(403)
  expect(staff.gamification.events).toHaveLength(0)
})

test('disponibilidade Hub usa a janela original: false preserva regra; null/erro e recuo/vencimento não viram false', async () => {
  const { NativeOwnGamificationService } = await import(
      '../../src/application/gamification/native-own-gamification.service'
    ),
    { NativeOwnGamificationUnavailableError } = await import(
      '../../src/domain/gamification/native-own-gamification.errors'
    )
  let at = Date.parse('2026-06-02T12:00:00.000Z'),
    calls = 0,
    networkCalls = 0,
    mode: 'false' | 'null' | 'throw' | 'expire' | 'rollback' = 'false'
  const clock = () => new Date(at),
    accountId = randomUUID(),
    actor = {
      kind: 'adult_account' as const,
      accountId,
      sessionId: randomUUID(),
      sessionExpiresAt: '2026-06-02T13:00:00.000Z',
    },
    service = new NativeOwnGamificationService({
      essentialPackage: () => null,
      clock,
      actors: {
        resolve: async (delivery) =>
          currentLearningActorFixture({
            kind: 'adult_account',
            accountId,
            role: 'customer',
            deliveryActor: delivery,
            clock,
            authCreatedAtUTC6: '2026-01-01T00:00:00.123456Z',
          }),
      },
      courses: {
        course: async () => {
          throw new Error('Não deve ler curso.')
        },
      },
      bands: {
        readingOf: async () => {
          throw new Error('Não deve ler a faixa.')
        },
      },
      tools: {
        forSession: async () => {
          throw new Error('Não deve ler as ferramentas.')
        },
      },
      store: {
        studioUnlocks: async () => {
          throw new Error('Não deve ler a paleta.')
        },
        courseUnlocks: async () => {
          throw new Error('Não deve ler conquistas.')
        },
        me: async () => {
          throw new Error('Não deve ler perfil.')
        },
        vacation: async () => {
          throw new Error('Não deve gravar férias.')
        },
        claimMission: async () => {
          throw new Error('Não deve resgatar missão.')
        },
        celebrateBand: async () => {
          throw new Error('Não deve celebrar faixa.')
        },
        courseChest: async () => {
          throw new Error('Não deve abrir baú de curso.')
        },
        trackChest: async () => {
          throw new Error('Não deve abrir baú da trilha.')
        },
        unitChest: async () => {
          throw new Error('Não deve abrir baú.')
        },
        missions: async (_context, available) => {
          calls++
          expect(available).toBe(false)
          return { daily: [], weekly: [], monthly: [] }
        },
      },
      community: {
        canUseAdultShowcase: async (user, origin, window, session) => {
          networkCalls++
          expect([user, origin]).toEqual([accountId, accountId])
          expect(window?.signal).toBeInstanceOf(AbortSignal)
          // Achado 3 do Hub: a sessão da conta vai junto, para a Mostra fechada resolver a licença.
          expect(session).toEqual(actor)
          if (mode === 'throw') throw new Error('Falha de transporte restrita.')
          if (mode === 'expire') at += 2001
          if (mode === 'rollback') at--
          return mode === 'null' ? null : false
        },
      },
    })
  await service.missions(actor)
  for (const value of ['null', 'throw', 'expire', 'rollback'] as const) {
    mode = value
    at = Date.parse('2026-06-02T12:00:00.000Z')
    const error = await service.missions(actor).then(
      () => null,
      (error: unknown) => error,
    )
    if (value === 'null' || value === 'throw')
      expect(error).toBeInstanceOf(NativeOwnGamificationUnavailableError)
    else expect(error).toBeInstanceOf(CurrentLearningActorUnavailableError)
  }
  expect(calls).toBe(1)
  expect(networkCalls).toBe(5)
})

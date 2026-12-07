import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { XP_VALUES } from '../../src/domain/gamification/gamification'
import { ESTUDIO_ACCESS_REF } from '../../src/domain/gamification/missions'
import { buildApp, grantCommunity, seedSampleCourse, signedWebhookHeaders } from '../helpers'

// A gamificação Kids pertence ao PERFIL da criança (sessão de estudo): `USER` é o perfil e
// `ACCOUNT` a conta do responsável, dona da posse do Estúdio. A conta adulta sozinha lê a
// gamificação ADULTA, nunca a da criança.
const USER = '22222222-2222-2222-2222-222222222222'
const ACCOUNT = '22222222-2222-4222-8222-2222222222aa'
const OTHER_AUTHOR = '33333333-3333-3333-3333-333333333333'
const authHeaders = {
  'x-auth-user-id': USER,
  'x-auth-account-id': ACCOUNT,
  'content-type': 'application/json',
}
// Equipe: sessão própria regular (sem perfil).
const staffHeaders = {
  'x-auth-user-id': '44444444-4444-4444-8444-444444444444',
  'x-auth-user-role': 'admin',
  'x-auth-user-status': 'active',
  'content-type': 'application/json',
}

type App = ReturnType<typeof buildApp>['app']
const readJson = (res: Response): Promise<any> => res.json()

const postStandalone = (app: App, body: object, deliveryId: string = randomUUID()) => {
  const raw = JSON.stringify(body)
  return app.handle(
    new Request('http://localhost/members/webhooks/showcase-standalone', {
      method: 'POST',
      headers: signedWebhookHeaders('/members/webhooks/showcase-standalone', raw, deliveryId),
      body: raw,
    }),
  )
}

const postPlaysMilestone = (app: App, body: object, deliveryId: string = randomUUID()) => {
  const raw = JSON.stringify(body)
  return app.handle(
    new Request('http://localhost/members/webhooks/plays-milestone', {
      method: 'POST',
      headers: signedWebhookHeaders('/members/webhooks/plays-milestone', raw, deliveryId),
      body: raw,
    }),
  )
}

const postRemix = (app: App, playId: string, headers: Record<string, string> = authHeaders) =>
  app.handle(
    new Request('http://localhost/members/gamification/remix?audience=kids', {
      method: 'POST',
      headers,
      body: JSON.stringify({ playId }),
    }),
  )

// Sem corpo nem content-type: o beacon de "criou hoje" só carrega a sessão.
const postActivity = (
  app: App,
  headers: Record<string, string> = { 'x-auth-user-id': USER, 'x-auth-account-id': ACCOUNT },
) =>
  app.handle(
    new Request('http://localhost/members/gamification/activity?audience=kids', {
      method: 'POST',
      headers,
    }),
  )

const getMe = (app: App) =>
  app.handle(
    new Request('http://localhost/members/gamification/me?audience=kids', {
      headers: authHeaders,
    }),
  )

const getMissions = (app: App) =>
  app.handle(
    new Request('http://localhost/members/gamification/missions/me?audience=kids', {
      headers: authHeaders,
    }),
  )

describe('publicar standalone no Mural — webhook /showcase-standalone', () => {
  test('grava o marco + XP diário (streak vivo); republicar no MESMO dia não dobra XP', async () => {
    const { app, gamification } = buildApp()

    const res = await postStandalone(app, {
      userId: USER,
      accountId: ACCOUNT,
      audience: 'kids',
      playId: randomUUID(),
    })
    expect(res.status).toBe(200)

    let me = await readJson(await getMe(app))
    expect(me.xp).toBe(XP_VALUES.STUDIO_PUBLISH_DAY)
    expect(me.streak.current).toBe(1)

    // O XP é do PERFIL: a sessão adulta (mesmo UUID do perfil, ou a conta do responsável) lê o
    // próprio espaço adulto e não enxerga o da criança; o perfil não pede a vitrine adulta.
    const meAs = (headers: Record<string, string>, audience: string) =>
      app.handle(
        new Request(`http://localhost/members/gamification/me?audience=${audience}`, { headers }),
      )
    for (const adult of [USER, ACCOUNT]) {
      const lido = await meAs({ 'x-auth-user-id': adult }, 'kids')
      expect(lido.status).toBe(200)
      expect((await readJson(lido)).xp).toBe(0)
    }
    expect((await meAs(authHeaders, 'adult')).status).toBe(403)

    // Republicar no MESMO dia (playId novo → marco novo, mas o XP diário dedupa
    // pelo sourceId determinístico do dia — spam de republicação não infla XP).
    const res2 = await postStandalone(app, {
      userId: USER,
      accountId: ACCOUNT,
      audience: 'kids',
      playId: randomUUID(),
    })
    expect(res2.status).toBe(200)

    me = await readJson(await getMe(app))
    expect(me.xp).toBe(XP_VALUES.STUDIO_PUBLISH_DAY)

    const marcos = gamification.events.filter(
      (e: { sourceType: string }) => e.sourceType === 'studio_published',
    )
    expect(marcos.length).toBe(2)
  })
})

describe('marcos de plays recebidos — webhook /plays-milestone', () => {
  test('10 jogadas → badge plays-10; 100 → plays-100; idempotente por playId', async () => {
    const { app, kidsJourneySnapshots } = buildApp()
    // O perfil Kids admitido na conta (o registro do members).
    kidsJourneySnapshots.owners.set(USER, ACCOUNT)
    const playId = randomUUID()

    expect(
      (
        await postPlaysMilestone(app, {
          userId: USER,
          accountId: ACCOUNT,
          audience: 'kids',
          playId,
          milestone: 10,
        })
      ).status,
    ).toBe(200)

    let me = await readJson(await getMe(app))
    expect(
      me.badges.find((b: { slug: string }) => b.slug === 'plays-10')?.unlockedAt,
    ).not.toBeNull()
    expect(me.badges.find((b: { slug: string }) => b.slug === 'plays-100')?.unlockedAt).toBeNull()
    // Marco não move XP/streak (amount 0).
    expect(me.xp).toBe(0)

    expect(
      (
        await postPlaysMilestone(app, {
          userId: USER,
          accountId: ACCOUNT,
          audience: 'kids',
          playId,
          milestone: 100,
        })
      ).status,
    ).toBe(200)

    me = await readJson(await getMe(app))
    expect(
      me.badges.find((b: { slug: string }) => b.slug === 'plays-100')?.unlockedAt,
    ).not.toBeNull()
  })
})

describe('missões gated por estudio-completo', () => {
  test('com posse e jornada liberada: semanal E mensal têm missões do estúdio; publicar/remixar andam o progresso', async () => {
    const { app, courses, entitlements, hubPlays, gamification } = buildApp()
    grantCommunity(entitlements, { userId: ACCOUNT, communityKey: ESTUDIO_ACCESS_REF })
    const foundation = seedSampleCourse(
      courses,
      'retention-foundation',
      'published',
      'kids',
      false,
      'primeiros-passos',
      '2d',
      1,
    )
    await gamification.award({
      userId: USER,
      accountId: ACCOUNT,
      audience: 'kids',
      today: '2026-06-02',
      now: new Date('2026-06-02T12:00:00Z'),
      privileged: false,
      events: [
        { sourceType: 'course_complete', sourceId: foundation.courseId, amount: 0 },
        { sourceType: 'course_showcased', sourceId: foundation.courseId, amount: 0 },
      ],
    })

    // Anda as duas fontes: publica standalone (webhook) + remixa um jogo de colega.
    await postStandalone(app, {
      userId: USER,
      accountId: ACCOUNT,
      audience: 'kids',
      playId: randomUUID(),
    })
    const originalPlay = randomUUID()
    hubPlays.set(originalPlay, { visible: true, authorId: OTHER_AUTHOR })
    const remixRes = await postRemix(app, originalPlay)
    expect(remixRes.status).toBe(200)
    expect(await readJson(remixRes)).toEqual({ recorded: true })

    const missions = await readJson(await getMissions(app))
    const weeklyStudio = missions.weekly.filter((m: { goalType: string }) =>
      ['studio_published', 'studio_remix'].includes(m.goalType),
    )
    const monthlyStudio = missions.monthly.filter((m: { goalType: string }) =>
      ['studio_published', 'studio_remix'].includes(m.goalType),
    )
    // O sorteio reserva a vaga; a apresentação exige também a liberação pedagógica.
    expect(weeklyStudio.length).toBeGreaterThanOrEqual(1)
    expect(monthlyStudio.length).toBeGreaterThanOrEqual(1)
    // O progresso deriva do ledger — as duas fontes têm 1 evento cada.
    for (const m of [...weeklyStudio, ...monthlyStudio]) {
      expect(m.progress).toBeGreaterThanOrEqual(1)
    }

    // Re-remixar o MESMO jogo é inerte (sourceId = playId do original).
    await postRemix(app, originalPlay)
    const remixEvents = gamification.events.filter(
      (e: { sourceType: string }) => e.sourceType === 'studio_remix',
    )
    expect(remixEvents.length).toBe(1)
  })

  test('sem posse: nenhuma missão do estúdio no set (não vaza produto)', async () => {
    const { app } = buildApp()
    const missions = await readJson(await getMissions(app))
    const all = [...missions.daily, ...missions.weekly, ...missions.monthly]
    expect(
      all.some((m: { goalType: string }) =>
        ['studio_published', 'studio_remix'].includes(m.goalType),
      ),
    ).toBe(false)
  })
})

describe('POST /members/gamification/remix — guards anti-farm', () => {
  test('sem posse do Estúdio → 403 ACCESS_DENIED', async () => {
    const { app, hubPlays } = buildApp()
    const playId = randomUUID()
    hubPlays.set(playId, { visible: true, authorId: OTHER_AUTHOR })
    const res = await postRemix(app, playId)
    expect(res.status).toBe(403)
  })

  test('playId desconhecido no hub (indisponível) → 503 sem gravar marco', async () => {
    const { app, entitlements, gamification } = buildApp()
    grantCommunity(entitlements, { userId: ACCOUNT, communityKey: ESTUDIO_ACCESS_REF })
    const res = await postRemix(app, randomUUID())
    expect(res.status).toBe(503)
    expect(await readJson(res)).toEqual({ recorded: false, reason: 'HUB_UNAVAILABLE' })
    expect(
      gamification.events.some((e: { sourceType: string }) => e.sourceType === 'studio_remix'),
    ).toBe(false)
  })

  test('post oculto/inexistente (visible=false) → 404 PLAY_NOT_FOUND', async () => {
    const { app, entitlements, hubPlays } = buildApp()
    grantCommunity(entitlements, { userId: ACCOUNT, communityKey: ESTUDIO_ACCESS_REF })
    const playId = randomUUID()
    hubPlays.set(playId, { visible: false, authorId: null })
    const res = await postRemix(app, playId)
    expect(res.status).toBe(404)
  })

  test('remixar o PRÓPRIO jogo → 200 inerte (SELF_REMIX, sem marco)', async () => {
    const { app, entitlements, hubPlays, gamification } = buildApp()
    grantCommunity(entitlements, { userId: ACCOUNT, communityKey: ESTUDIO_ACCESS_REF })
    const playId = randomUUID()
    hubPlays.set(playId, { visible: true, authorId: USER })
    const res = await postRemix(app, playId)
    expect(res.status).toBe(200)
    expect(await readJson(res)).toEqual({ recorded: false, reason: 'SELF_REMIX' })
    expect(
      gamification.events.some((e: { sourceType: string }) => e.sourceType === 'studio_remix'),
    ).toBe(false)
  })

  test('equipe (privileged) pula o gate de posse', async () => {
    const { app, hubPlays } = buildApp()
    const playId = randomUUID()
    hubPlays.set(playId, { visible: true, authorId: OTHER_AUTHOR })
    const res = await postRemix(app, playId, staffHeaders)
    expect(res.status).toBe(200)
    expect(await readJson(res)).toEqual({ recorded: true })
  })
})

describe('POST /members/gamification/activity — XP diário de CRIAR no Estúdio', () => {
  test('com posse: 1º do dia rende 10 XP e MOVE o streak; repetir no MESMO dia não dobra', async () => {
    const { app, entitlements, gamification } = buildApp()
    grantCommunity(entitlements, { userId: ACCOUNT, communityKey: ESTUDIO_ACCESS_REF })

    const res = await postActivity(app)
    expect(res.status).toBe(200)
    expect(await readJson(res)).toEqual({ recorded: true })

    let me = await readJson(await getMe(app))
    expect(me.xp).toBe(XP_VALUES.STUDIO_ACTIVITY_DAY)
    expect(me.streak.current).toBe(1)

    // Autosave dispara de novo no mesmo dia → inerte pelo sourceId determinístico do dia.
    await postActivity(app)
    me = await readJson(await getMe(app))
    expect(me.xp).toBe(XP_VALUES.STUDIO_ACTIVITY_DAY)

    const events = gamification.events.filter(
      (e: { sourceType: string }) => e.sourceType === 'studio_activity_day',
    )
    expect(events.length).toBe(1)
  })

  test('sem posse do Estúdio → 403 ACCESS_DENIED, sem XP', async () => {
    const { app, gamification } = buildApp()
    const res = await postActivity(app)
    expect(res.status).toBe(403)
    expect(
      gamification.events.some(
        (e: { sourceType: string }) => e.sourceType === 'studio_activity_day',
      ),
    ).toBe(false)
  })

  test('equipe (privileged) pula o gate de posse', async () => {
    const { app } = buildApp()
    const res = await postActivity(app, staffHeaders)
    expect(res.status).toBe(200)
    expect(await readJson(res)).toEqual({ recorded: true })
  })
})

describe('durable publication source beyond delivery-id retention', () => {
  test('standalone retry on a later day, including a legacy marker, never creates new daily XP', async () => {
    const ctx = buildApp()
    const playId = randomUUID()
    const body = { userId: USER, accountId: ACCOUNT, audience: 'kids', playId }
    expect((await postStandalone(ctx.app, body)).status).toBe(200)
    const before = structuredClone(ctx.gamification.events)
    ctx.processed.seen.clear()
    ctx.clockRef.now = new Date('2026-08-03T12:00:00Z')
    expect(
      (await postStandalone(ctx.app, { ...body, publishedAt: '2026-06-02T12:00:00Z' })).status,
    ).toBe(200)
    expect(ctx.gamification.events).toEqual(before)
    expect((await readJson(await getMe(ctx.app))).xp).toBe(XP_VALUES.STUDIO_PUBLISH_DAY)
  })
  test('delayed first delivery credits its original day without regressing newer streak/wallet state', async () => {
    const ctx = buildApp({ now: new Date('2026-08-03T12:00:00Z') })
    const send = (playId: string, publishedAt: string) =>
      postStandalone(ctx.app, {
        userId: USER,
        accountId: ACCOUNT,
        audience: 'kids',
        playId,
        publishedAt,
      })
    expect((await send(randomUUID(), ctx.clockRef.now.toISOString())).status).toBe(200)
    const current = structuredClone([...ctx.gamification.profiles.values()])
    const delayedId = randomUUID()
    expect((await send(delayedId, '2026-06-02T12:00:00Z')).status).toBe(200)
    const profile = [...ctx.gamification.profiles.values()][0]!
    expect(profile.lastActivityDate).toBe(current[0]!.lastActivityDate)
    expect(profile.streakCurrent).toBe(current[0]!.streakCurrent)
    expect(profile.streakFreezes).toBe(current[0]!.streakFreezes)
    expect(
      ctx.gamification.events
        .find((event) => event.sourceId === delayedId)
        ?.createdAt.toISOString(),
    ).toBe('2026-06-02T12:00:00.000Z')
    const count = ctx.gamification.events.length
    ctx.processed.seen.clear()
    ctx.clockRef.now = new Date('2026-09-04T12:00:00Z')
    expect((await send(delayedId, '2026-06-02T12:00:00Z')).status).toBe(200)
    expect(ctx.gamification.events).toHaveLength(count)
  })
  test('a signed challenge delivered next month uses publication time and durable monthly source', async () => {
    const ctx = buildApp({ now: new Date('2026-08-03T12:00:00Z') })
    const body = {
      userId: USER,
      accountId: ACCOUNT,
      audience: 'kids',
      challengeKey: 'm:2026-06',
      publishedAt: '2026-06-02T12:00:00Z',
    }
    const send = () => {
      const raw = JSON.stringify(body)
      return ctx.app.handle(
        new Request('http://localhost/members/webhooks/challenge', {
          method: 'POST',
          headers: signedWebhookHeaders('/members/webhooks/challenge', raw, randomUUID()),
          body: raw,
        }),
      )
    }
    expect((await send()).status).toBe(200)
    const first = ctx.gamification.events.filter((event) => event.sourceType === 'challenge_entry')
    expect(first).toHaveLength(1)
    expect(first[0]?.createdAt.toISOString()).toBe('2026-06-02T12:00:00.000Z')
    ctx.processed.seen.clear()
    ctx.clockRef.now = new Date('2026-09-04T12:00:00Z')
    expect((await send()).status).toBe(200)
    expect(
      ctx.gamification.events.filter((event) => event.sourceType === 'challenge_entry'),
    ).toEqual(first)
  })
})

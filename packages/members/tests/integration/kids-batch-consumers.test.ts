import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

/*
 * Lote FK (07/12/2026): as leituras em lote sem o posto da Jornada. A aura dos avatares é a divisão
 * da liga (G1b); a visão geral do Admin traz a faixa do retrato guardado; o perfil público exige sessão atual e guarda de pares, além do registro do perfil.
 */

test('avatares e visão geral do Admin numa ida: a divisão e a faixa do retrato, sem posto', async () => {
  const ctx = buildApp(),
    first = randomUUID(),
    second = randomUUID(),
    unknown = randomUUID()
  ctx.gamification.learnerBands.set(first, 'explorador')
  ctx.gamification.learnerBands.set(second, null)
  const ids = [first, second, unknown].join(',')
  const avatars = await ctx.app.handle(
    new Request(`http://localhost/members/avatars?ids=${ids}&audience=kids`, {
      headers: { 'x-auth-user-id': first, 'x-auth-account-id': randomUUID() },
    }),
  )
  expect(avatars.status).toBe(200)
  const batch = await avatars.json()
  expect(batch.avatars[first]).toEqual({ photoUrl: null, division: null })
  for (const id of [second, unknown]) expect(batch.avatars[id]).toBeUndefined()
  const overview = await ctx.app.handle(
    new Request(`http://localhost/members/admin/profiles-overview?profileIds=${ids}`),
  )
  expect(overview.status).toBe(200)
  const body = await overview.json()
  // Com retrato: a faixa dele (nula sem data e sem turma); sem retrato: nula.
  expect(body.profiles.map((row: { ageBand: string | null }) => row.ageBand)).toEqual([
    'explorador',
    null,
    null,
  ])
  for (const row of body.profiles) {
    expect(row).not.toHaveProperty('levelSlug')
    expect(row).not.toHaveProperty('journeyUnavailable')
    expect(row.xp).toBe(0)
  }
})

test('o perfil registrado abre na própria sessão sem posto; o desconhecido é indisponível', async () => {
  const ctx = buildApp(),
    userId = randomUUID(),
    accountId = randomUUID()
  ctx.kidsJourneySnapshots.owners.set(userId, accountId)
  const response = await ctx.app.handle(
    new Request(`http://localhost/members/profiles/${userId}/public?audience=kids`, {
      headers: { 'x-auth-user-id': userId, 'x-auth-account-id': accountId },
    }),
  )
  expect(response.status).toBe(200)
  const body = await response.json()
  expect(body.xp).toBe(0)
  expect(body).not.toHaveProperty('level')
  const unknownId = randomUUID()
  const missing = await ctx.app.handle(
    new Request(`http://localhost/members/profiles/${unknownId}/public?audience=kids`, {
      headers: { 'x-auth-user-id': userId, 'x-auth-account-id': accountId },
    }),
  )
  expect(missing.status).toBe(403)
})

test('o ranking traz o XP e a divisão, sem posto nem marca de Jornada indisponível', async () => {
  const ctx = buildApp(),
    userId = randomUUID()
  const course = seedSampleCourse(ctx.courses, 'canonical-ranking', 'published', 'kids')
  grantLifetime(ctx.entitlements, { userId, courseRef: course.slug })
  await ctx.gamification.award({
    userId,
    accountId: userId,
    audience: 'kids',
    events: [{ sourceType: 'lesson_complete', sourceId: randomUUID(), amount: 25 }],
    today: '2026-06-02',
    now: new Date('2026-06-02T12:00:00Z'),
    privileged: false,
  })
  const response = await ctx.app.handle(
    new Request('http://localhost/members/gamification/ranking?audience=kids', {
      headers: { 'x-auth-user-id': userId },
    }),
  )
  expect(response.status).toBe(200)
  const body = await response.json()
  expect(body.items).toHaveLength(1)
  expect(body.items[0]).toMatchObject({ xp: 25, division: null })
  expect(body.items[0]).not.toHaveProperty('levelSlug')
  expect(body.items[0]).not.toHaveProperty('journeyUnavailable')
  expect(body.items[0]).not.toHaveProperty('accountId')
})

test('as fotos da escolha de aparelho exigem a guarda do consumidor e não leem a Jornada', async () => {
  const ctx = buildApp(),
    userId = randomUUID()
  const request = (consumer?: string) =>
    ctx.app.handle(
      new Request('http://localhost/members/internal/device-avatars', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(consumer ? { 'x-consumer-id': consumer } : {}),
        },
        body: JSON.stringify({ profileIds: [userId] }),
      }),
    )
  expect((await request()).status).toBe(401)
  const response = await request('member-shell')
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ photos: { [userId]: null } })
})

test('a liga traz o XP da semana e a divisão de cada um, sem posto', async () => {
  const ctx = buildApp(),
    userId = randomUUID(),
    peerId = randomUUID()
  const course = seedSampleCourse(ctx.courses, 'canonical-league', 'published', 'kids')
  for (const id of [userId, peerId]) {
    grantLifetime(ctx.entitlements, { userId: id, courseRef: course.slug })
    ctx.gamification.leagueMemberships.push({
      userId: id,
      accountId: id,
      audience: 'kids',
      weekKey: 'w:2026-06-01',
      tier: 'bronze',
      band: null,
    })
  }
  const response = await ctx.app.handle(
    new Request('http://localhost/members/gamification/league/me?audience=kids', {
      headers: { 'x-auth-user-id': userId },
    }),
  )
  expect(response.status).toBe(200)
  const { entries } = await response.json()
  expect(entries.find((row: { isMe: boolean }) => row.isMe)).toMatchObject({ weeklyXp: 0 })
  for (const row of entries) {
    expect(row).not.toHaveProperty('levelSlug')
    expect(row).not.toHaveProperty('journeyUnavailable')
    expect(row).not.toHaveProperty('accountId')
    expect(row).not.toHaveProperty('profileId')
  }
})

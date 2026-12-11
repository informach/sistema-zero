import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { buildApp } from '../helpers'

// Tempo de uso da área da criança (Famílias e Escolas, lote 4; tela B12): o batimento soma, o
// limite dos pais fecha, e os pais leem o dia e a semana.

const TOKEN = 'internal-token-16-chars!!'
const NOW = new Date('2026-11-28T15:00:00.000Z')

function ids() {
  return { accountId: randomUUID(), profileId: randomUUID() }
}

function childHeaders(profileId: string, accountId: string, extra: Record<string, string> = {}) {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': profileId,
    'x-auth-account-id': accountId,
    'x-auth-kids-context': 'student',
    ...extra,
  }
}

function parentHeaders(accountId: string, extra: Record<string, string> = {}) {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': accountId,
    'x-auth-regular-session-id': '11111111-1111-4111-8111-111111111111',
    ...extra,
  }
}

function beat(
  ctx: ReturnType<typeof buildApp>,
  headers: Record<string, string>,
  action: 'beat' | 'pause' = 'beat',
  tabId = 'aba-1',
) {
  return ctx.app.handle(
    new Request('http://local/members/usage/heartbeat', {
      method: 'POST',
      headers,
      body: JSON.stringify({ action, tabId }),
    }),
  )
}

function later(ctx: ReturnType<typeof buildApp>, ms: number) {
  ctx.clockRef.now = new Date(ctx.clockRef.now.getTime() + ms)
}

describe('tempo de uso: o batimento', () => {
  test('a criança soma o tempo entre os batimentos e a pausa para o relógio', async () => {
    const ctx = buildApp({ internalToken: TOKEN, now: NOW })
    const { accountId, profileId } = ids()
    const headers = childHeaders(profileId, accountId)

    const first = await beat(ctx, headers)
    expect(first.status).toBe(200)
    expect(await first.json()).toMatchObject({ todaySeconds: 0, counted: true, blocked: false })

    later(ctx, 15_000)
    expect((await (await beat(ctx, headers)).json()).todaySeconds).toBe(15)
    later(ctx, 6_000)
    expect((await (await beat(ctx, headers, 'pause')).json()).todaySeconds).toBe(21)

    // Parado: a volta não conta o tempo em que a área ficou escondida.
    later(ctx, 600_000)
    expect((await (await beat(ctx, headers)).json()).todaySeconds).toBe(21)
    expect(ctx.usageTimeRepo.clocks.get(profileId)?.accountId).toBe(accountId)
  })

  test('a pausa de uma aba escondida não para a aba que a criança está usando', async () => {
    const ctx = buildApp({ internalToken: TOKEN, now: NOW })
    const { accountId, profileId } = ids()
    const headers = childHeaders(profileId, accountId)
    await beat(ctx, headers, 'beat', 'aba-a')
    later(ctx, 5_000)
    expect((await (await beat(ctx, headers, 'beat', 'aba-b')).json()).todaySeconds).toBe(5)
    // A aba A ficou escondida e manda a pausa depois do batimento da B: o relógio segue da B.
    later(ctx, 2_000)
    expect((await (await beat(ctx, headers, 'pause', 'aba-a')).json()).todaySeconds).toBe(7)
    later(ctx, 13_000)
    expect((await (await beat(ctx, headers, 'beat', 'aba-b')).json()).todaySeconds).toBe(20)
  })

  test('o perfil da equipe conta normalmente; a sessão de suporte não conta', async () => {
    const ctx = buildApp({ internalToken: TOKEN, now: NOW })
    const { accountId, profileId } = ids()
    const staff = await beat(
      ctx,
      childHeaders(profileId, accountId, {
        'x-auth-user-role': 'admin',
        'x-auth-user-status': 'active',
      }),
    )
    expect(await staff.json()).toMatchObject({ counted: true, blocked: false, limitMinutes: null })
    const support = await beat(
      ctx,
      childHeaders(profileId, accountId, {
        'x-auth-impersonator-id': randomUUID(),
      }),
    )
    expect(await support.json()).toMatchObject({
      counted: false,
      blocked: false,
      limitMinutes: null,
    })
    expect(ctx.usageTimeRepo.clocks.size).toBe(1)
  })

  test('o estudo próprio do perfil conta mesmo com papel de equipe na conta', async () => {
    const ctx = buildApp({ internalToken: TOKEN, now: NOW })
    const { accountId, profileId } = ids()
    const response = await beat(
      ctx,
      childHeaders(profileId, accountId, {
        'x-auth-user-role': 'admin',
        'x-auth-user-status': 'active',
      }),
    )
    expect(await response.json()).toMatchObject({ counted: true, todaySeconds: 0 })
    expect(ctx.usageTimeRepo.clocks.size).toBe(1)
  })

  test('sessão da conta (responsável) não conta', async () => {
    const ctx = buildApp({ internalToken: TOKEN, now: NOW })
    const { accountId } = ids()
    expect(await (await beat(ctx, parentHeaders(accountId))).json()).toMatchObject({
      counted: false,
    })
  })

  test('pedido inválido é recusado', async () => {
    const ctx = buildApp({ internalToken: TOKEN, now: NOW })
    const { accountId, profileId } = ids()
    const res = await ctx.app.handle(
      new Request('http://local/members/usage/heartbeat', {
        method: 'POST',
        headers: childHeaders(profileId, accountId),
        body: JSON.stringify({ action: 'parar', tabId: 'aba-1' }),
      }),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(res.status).toBeLessThan(500)
  })
})

describe('tempo de uso: o limite dos pais', () => {
  test('avisa nos últimos 5 minutos e fecha quando o tempo acaba; a leitura do dia diz o mesmo', async () => {
    const ctx = buildApp({ internalToken: TOKEN, now: NOW })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    await ctx.app.handle(
      new Request(`http://local/members/parents/children/${profileId}/controls`, {
        method: 'PUT',
        headers: parentHeaders(accountId),
        body: JSON.stringify({ dailyLimitMinutes: 15 }),
      }),
    )
    ctx.usageTimeRepo.seed(profileId, '2026-11-28', 10 * 60)
    const headers = childHeaders(profileId, accountId)

    const warned = await (await beat(ctx, headers)).json()
    expect(warned).toMatchObject({
      limitMinutes: 15,
      remainingSeconds: 300,
      warn: true,
      blocked: false,
    })

    ctx.usageTimeRepo.seed(profileId, '2026-11-28', 15 * 60)
    const today = await (
      await ctx.app.handle(new Request('http://local/members/usage/today', { headers }))
    ).json()
    expect(today).toMatchObject({ remainingSeconds: 0, blocked: true, warn: false })

    // No dia seguinte (São Paulo), abre de novo.
    ctx.clockRef.now = new Date('2026-11-29T12:00:00.000Z')
    expect(
      (
        await (
          await ctx.app.handle(new Request('http://local/members/usage/today', { headers }))
        ).json()
      ).blocked,
    ).toBe(false)
  })
})

describe('tempo de uso: a leitura dos pais', () => {
  test('hoje e os últimos 7 dias, só para a conta dona do perfil', async () => {
    const ctx = buildApp({ internalToken: TOKEN, now: NOW })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    ctx.usageTimeRepo.seed(profileId, '2026-11-28', 1800)
    ctx.usageTimeRepo.seed(profileId, '2026-11-25', 13_200)
    ctx.usageTimeRepo.seed(profileId, '2026-11-01', 9999)
    const url = `http://local/members/parents/children/${profileId}/usage`

    const res = await ctx.app.handle(new Request(url, { headers: parentHeaders(accountId) }))
    expect(res.status).toBe(200)
    const { usage } = await res.json()
    expect(usage).toMatchObject({ todaySeconds: 1800, weekSeconds: 15_000, activeDays: 2 })
    expect(usage.days).toHaveLength(7)
    expect(usage.days.at(-1)).toEqual({ day: '2026-11-28', seconds: 1800 })

    const other = await ctx.app.handle(new Request(url, { headers: parentHeaders(randomUUID()) }))
    expect(other.status).toBe(404)

    const child = await ctx.app.handle(
      new Request(url, { headers: childHeaders(profileId, accountId) }),
    )
    expect(child.status).toBe(403)
  })
})

test('acompanhamento de uso exige read_progress, sem herdar consentimentos ou matrícula', async () => {
  const { accountId, profileId } = ids(),
    asked: string[] = []
  const ctx = buildApp({
    internalToken: TOKEN,
    now: NOW,
    guardianAuthority: {
      authorize: async (request) => {
        asked.push(request.permission)
        const allowed =
          request.actor.userId === accountId &&
          request.profileId === profileId &&
          request.permission === 'read_progress'
        return {
          ...request,
          allowed,
          authorizationVersion: allowed ? 1 : null,
          validUntil: new Date(NOW.getTime() + 2_000).toISOString(),
        }
      },
    },
  })
  ctx.usageTimeRepo.seed(profileId, '2026-11-28', 600)
  const usage = await ctx.app.handle(
    new Request(`http://local/members/parents/children/${profileId}/usage`, {
      headers: parentHeaders(accountId),
    }),
  )
  expect(usage.status).toBe(200)
  expect(usage.headers.get('cache-control')).toBe('private, no-store')
  expect((await usage.json()).usage.todaySeconds).toBe(600)
  const controls = await ctx.app.handle(
    new Request(`http://local/members/parents/children/${profileId}/controls`, {
      headers: parentHeaders(accountId),
    }),
  )
  expect(controls.status).toBe(404)
  expect(asked).toEqual(['read_progress', 'manage_consents'])
})

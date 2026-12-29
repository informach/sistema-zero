import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { GetGuardianChildBandsService } from '../../src/application/children-stats/get-guardian-child-bands.service'
import { buildApp } from '../helpers'

// Mesa da família (15/12/2026): a faixa de cada criança para a moldura do Família.
const token = 'guardian-child-bands-test-token'
const actor = { userId: randomUUID(), sessionId: randomUUID() }
const headers = {
  'x-internal-token': token,
  'x-auth-user-id': actor.userId,
  'x-auth-user-status': 'active',
  'x-auth-regular-session-id': actor.sessionId,
}

function fixture(options: { denied?: string[]; down?: boolean; slow?: boolean } = {}) {
  let now = new Date('2026-12-15T15:00:00Z')
  const asked: { profileId: string; permission: string }[] = []
  const read: string[][] = []
  const service = new GetGuardianChildBandsService({
    clock: () => now,
    authority: {
      async authorize(request) {
        if (options.down) throw new Error('auth fora')
        asked.push({ profileId: request.profileId, permission: request.permission })
        const allowed = !options.denied?.includes(request.profileId)
        return {
          ...request,
          allowed,
          authorizationVersion: allowed ? 3 : null,
          validUntil: new Date(now.getTime() + 2000).toISOString(),
        }
      },
    },
    bands: {
      async bandsOf(ids) {
        read.push([...ids])
        if (options.slow) now = new Date(now.getTime() + 2500)
        return new Map<string, AgeBand | null>(
          ids.map((id, index) => [id.toLowerCase(), index === 0 ? 'explorador' : null]),
        )
      },
    },
  })
  const ctx = buildApp({ internalToken: token, guardianChildBands: service })
  return {
    asked,
    read,
    get: (ids: string) =>
      ctx.app.handle(
        new Request(`http://members.test/members/parents/children-bands?profileIds=${ids}`, {
          headers,
        }),
      ),
  }
}

test('devolve a faixa de cada criança acompanhada, pela régua do resumo', async () => {
  const theo = randomUUID(),
    sofia = randomUUID(),
    ctx = fixture()
  const response = await ctx.get(`${theo},${sofia}`)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toEqual({
    bands: [
      { profileId: theo, band: 'explorador' },
      { profileId: sofia, band: null },
    ],
  })
  expect(ctx.asked).toEqual([
    { profileId: theo, permission: 'read_progress' },
    { profileId: sofia, permission: 'read_progress' },
  ])
})

test('perfil que o responsável não acompanha fica de fora, sem ler a faixa dele', async () => {
  const theo = randomUUID(),
    outro = randomUUID(),
    ctx = fixture({ denied: [outro] })
  const response = await ctx.get(`${theo},${outro}`)
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ bands: [{ profileId: theo, band: 'explorador' }] })
  expect(ctx.read).toEqual([[theo]])
})

test('Auth fora do ar recusa o pedido inteiro, nunca uma lista parcial', async () => {
  const response = await fixture({ down: true }).get(randomUUID())
  expect(response.status).toBe(503)
  expect((await response.json()).error.code).toBe('PARENT_AUTHORITY_UNAVAILABLE')
})

test('a janela da autorização que passa durante a leitura recusa', async () => {
  const response = await fixture({ slow: true }).get(randomUUID())
  expect(response.status).toBe(503)
})

test('sem perfil ou com perfil repetido é pedido inválido', async () => {
  const id = randomUUID(),
    ctx = fixture()
  expect((await ctx.get('')).status).toBe(400)
  expect((await ctx.get(`${id},${id}`)).status).toBe(400)
  expect(ctx.asked).toEqual([])
})

test('sem o serviço composto, a rota é indisponível', async () => {
  const ctx = buildApp({ internalToken: token })
  const response = await ctx.app.handle(
    new Request(`http://members.test/members/parents/children-bands?profileIds=${randomUUID()}`, {
      headers,
    }),
  )
  expect(response.status).toBe(503)
})

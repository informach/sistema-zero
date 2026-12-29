import { describe, expect, test } from 'bun:test'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { FamilyShowcaseRosterService } from '../../src/application/family/family-showcase-roster.service'
import { FamilyMembershipNotFoundError } from '../../src/domain/family/family-membership'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { familyShowcaseRosterRoutes } from '../../src/interfaces/http/routes/family-showcase-roster.routes'

const viewer = '11111111-1111-4111-8111-111111111111'
const session = '22222222-2222-4222-8222-222222222222'
const partner = '33333333-3333-4333-8333-333333333333'
const familyA = '44444444-4444-4444-8444-444444444444'
const familyB = '55555555-5555-4555-8555-555555555555'
const familyClosed = '66666666-6666-4666-8666-666666666666'
const childA = '77777777-7777-4777-8777-777777777777'
const childB = '88888888-8888-4888-8888-888888888888'
const token = 'family-showcase-roster-token'

const actor: VerifiedActor = {
  actorId: viewer,
  sessionId: session,
  familyId: null,
  kind: 'adult',
  effectiveProfileId: null,
  supportCaseId: null,
  authorizationVersion: 1,
}

const guarded = (profileId: string) => ({ kind: 'guarded_profile', profile: { profileId } })
const legacy = (id: string) => ({ kind: 'legacy_profile', profile: { id } })

function service(
  opts: {
    families?: { id: string; state: string }[]
    adults?: Record<string, string[] | 'gone'>
    pages?: { profiles: unknown[]; nextCursor: string | null }[]
  } = {},
) {
  const seen = { sessions: [] as string[][], pages: [] as (string | null)[], read: [] as string[] }
  const roster = new FamilyShowcaseRosterService(
    {
      async resolveParentSession(userId: string, sessionId: string) {
        seen.sessions.push([userId, sessionId])
        return { actor, recentAuthentication: false }
      },
      async listFamilies() {
        return { families: opts.families ?? [], nextCursor: null }
      },
    } as never,
    {
      async list(_actor: VerifiedActor, page: { after: string | null }) {
        seen.pages.push(page.after)
        const pages = opts.pages ?? [{ profiles: [], nextCursor: null }]
        return pages[seen.pages.length - 1] ?? { profiles: [], nextCursor: null }
      },
    } as never,
    {
      async readMembership(_actor: VerifiedActor, familyId: string) {
        seen.read.push(familyId)
        const adults = opts.adults?.[familyId]
        if (adults === 'gone' || !adults) throw new FamilyMembershipNotFoundError()
        return { adults: adults.map((userId) => ({ userId })) }
      },
    } as never,
  )
  return { roster, seen }
}

describe('FamilyShowcaseRosterService', () => {
  test('o viewer entra sempre; adultos das famílias abertas e crianças do diretório dele', async () => {
    const { roster, seen } = service({
      families: [
        { id: familyA, state: 'active' },
        { id: familyB, state: 'recovery_pending' },
        { id: familyClosed, state: 'closed' },
      ],
      adults: { [familyA]: [viewer, partner], [familyB]: 'gone' },
      pages: [
        { profiles: [guarded(childA)], nextCursor: childA },
        { profiles: [legacy(childB)], nextCursor: null },
      ],
    })
    const result = await roster.execute({ actor: { userId: viewer, sessionId: session } })
    expect(result).toEqual({
      viewerId: viewer,
      adults: [viewer, partner],
      children: [childA, childB],
    })
    expect(seen.sessions).toEqual([[viewer, session]])
    expect(seen.pages).toEqual([null, childA])
    // A família fechada nem é lida; a família em que ele já não é adulto atual some calada.
    expect(seen.read).toEqual([familyA, familyB])
  })

  test('sem família e sem criança: só o próprio viewer', async () => {
    const { roster } = service()
    expect(await roster.execute({ actor: { userId: viewer, sessionId: session } })).toEqual({
      viewerId: viewer,
      adults: [viewer],
      children: [],
    })
  })

  test('corpo fora do contrato é recusado antes de qualquer leitura', async () => {
    const { roster, seen } = service()
    await expect(roster.execute({ actor: { userId: viewer } })).rejects.toThrow()
    await expect(
      roster.execute({ actor: { userId: viewer, sessionId: session }, extra: 1 }),
    ).rejects.toThrow()
    expect(seen.sessions).toEqual([])
  })

  test('erro inesperado ao ler a pertença sobe (nunca vira família vazia)', async () => {
    const roster = new FamilyShowcaseRosterService(
      {
        async resolveParentSession() {
          return { actor, recentAuthentication: false }
        },
        async listFamilies() {
          return { families: [{ id: familyA, state: 'active' }], nextCursor: null }
        },
      } as never,
      { list: async () => ({ profiles: [], nextCursor: null }) } as never,
      {
        async readMembership() {
          throw new Error('banco fora')
        },
      } as never,
    )
    await expect(roster.execute({ actor: { userId: viewer, sessionId: session } })).rejects.toThrow(
      'banco fora',
    )
  })
})

describe('POST /auth/internal/family-showcase-roster', () => {
  function app(configured = true) {
    const seen: unknown[] = []
    const logger = createLogger({ level: 'error' })
    const server = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(
        familyShowcaseRosterRoutes({
          service: {
            async execute(body: unknown) {
              seen.push(body)
              return { viewerId: viewer, adults: [viewer], children: [] }
            },
          } as never,
          internalToken: configured ? token : undefined,
        }),
      )
    return { server, seen }
  }
  const post = (
    server: { handle(request: Request): Promise<Response> },
    headers: Record<string, string>,
    body: unknown,
  ) =>
    server.handle(
      new Request('http://auth.test/auth/internal/family-showcase-roster', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      }),
    )
  const body = { actor: { userId: viewer, sessionId: session } }

  test('token obrigatório, sem headers de usuário, corpo estrito e no-store', async () => {
    const ok = app()
    const response = await post(ok.server, { 'x-internal-token': token }, body)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(ok.seen).toEqual([body])

    expect((await post(app().server, {}, body)).status).toBe(401)
    expect((await post(app().server, { 'x-internal-token': 'outro' }, body)).status).toBe(401)
    expect((await post(app(false).server, { 'x-internal-token': token }, body)).status).toBe(401)
    const forged = app()
    expect(
      (await post(forged.server, { 'x-internal-token': token, 'x-auth-user-id': viewer }, body))
        .status,
    ).toBe(401)
    expect(forged.seen).toEqual([])
    const strict = app()
    expect(
      (await post(strict.server, { 'x-internal-token': token }, { ...body, extra: true })).status,
    ).toBe(400)
    expect(
      (
        await post(
          strict.server,
          { 'x-internal-token': token },
          { actor: { userId: viewer, sessionId: session, profileId: childA } },
        )
      ).status,
    ).toBe(400)
    expect(
      (
        await post(
          strict.server,
          { 'x-internal-token': token },
          { actor: { userId: 'x', sessionId: session } },
        )
      ).status,
    ).toBe(400)
    expect(strict.seen).toEqual([])
  })
})

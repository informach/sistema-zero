import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AdultAuthorNames } from '../../src/application/adult-author-names'
import { FamilyShowcaseService } from '../../src/application/showcase/family-showcase.service'
import { FamilyShowcaseReadContext } from '../../src/domain/showcase/family-showcase-read-context'
import { createFamilyShowcaseRosterV2HttpGateway } from '../../src/infrastructure/gateways/family-showcase-roster-v2-http.gateway'
import { adultSubject, familyRosterFrame } from '../support/family-showcase-v2-fixture'

const actor = {
  userId: randomUUID(),
  sessionId: randomUUID(),
  sessionExpiresAt: '2099-01-01T00:00:00.000Z',
}
test('V2 usa prazo original, token, consumidor fechado e redirect:error, nunca V1', async () => {
  let observed: RequestInit | undefined
  const source = createFamilyShowcaseRosterV2HttpGateway({
    baseUrl: 'http://auth.test',
    internalToken: 'synthetic',
    timeoutMs: 5000,
    async fetchImpl(url, init) {
      observed = init
      expect(url.pathname).toBe('/auth/internal/family-showcase-roster/v2')
      return Response.json(
        familyRosterFrame(JSON.parse(String(init.body)), [adultSubject(actor.userId)]),
      )
    },
  })
  const ctx = await FamilyShowcaseReadContext.capture(actor, source)
  expect(ctx.viewerId).toBe(actor.userId)
  expect(observed?.redirect).toBe('error')
  expect(observed?.cache).toBe('no-store')
  expect(observed?.headers).toMatchObject({
    'x-internal-token': 'synthetic',
    'x-consumer-id': 'hub',
  })
})
test('nega echo divergente e prazo excedido durante rede', async () => {
  await expect(
    FamilyShowcaseReadContext.capture(actor, {
      async read(request) {
        return familyRosterFrame({ ...request, operationId: randomUUID() }, [
          adultSubject(actor.userId),
        ])
      },
    }),
  ).rejects.toMatchObject({ code: 'ACCESS_UNAVAILABLE' })
  let at = Date.now()
  const start = at
  await expect(
    FamilyShowcaseReadContext.capture(
      actor,
      {
        async read(request) {
          at = start + 2000
          return familyRosterFrame(request, [adultSubject(actor.userId)])
        },
      },
      () => new Date(at),
    ),
  ).rejects.toMatchObject({ code: 'ACCESS_UNAVAILABLE' })
})
test('observador rejeita regressão, NaN e mutação do frame, inclusive após captura', async () => {
  let at = Date.now()
  const start = at
  const ctx = await FamilyShowcaseReadContext.capture(
    actor,
    {
      async read(request) {
        return familyRosterFrame(request, [adultSubject(actor.userId)])
      },
    },
    () => new Date(at),
  )
  ctx.frame.request.actor.userId = randomUUID()
  expect(() => ctx.assertCurrent()).toThrow()
  at = start - 1
  expect(() => ctx.assertCurrent()).toThrow()
  at = Number.NaN
  expect(() => ctx.assertCurrent()).toThrow()
})
test('prazo expira na projeção de nomes: nenhum DTO parcial sai', async () => {
  let at = Date.now()
  const start = at
  const service = new FamilyShowcaseService({
    clock: () => new Date(at),
    roster: {
      async read(request) {
        return familyRosterFrame(request, [adultSubject(actor.userId)])
      },
    },
    threads: {
      async listFamilyShowcase() {
        return {
          items: [
            {
              threadId: randomUUID(),
              authorId: actor.userId,
              authorKind: 'adult',
              title: 'Jogo',
              playId: randomUUID(),
              coverImageUrl: null,
              createdAt: new Date(start),
            },
          ],
          hasMore: false,
          nextCursor: null,
        }
      },
    },
    adultNames: new AdultAuthorNames({
      async read() {
        at = start + 2000
        return new Map()
      },
    }),
    members: {},
  })
  await expect(service.execute(actor)).rejects.toMatchObject({ code: 'ACCESS_UNAVAILABLE' })
})
test('fonte ausente, 404 V2 e hash inválido não voltam a V1/lista vazia', async () => {
  const source = createFamilyShowcaseRosterV2HttpGateway({
    baseUrl: 'http://auth.test',
    internalToken: 'synthetic',
    timeoutMs: 2000,
    fetchImpl: async () => new Response('{}', { status: 404 }),
  })
  await expect(FamilyShowcaseReadContext.capture(actor, source)).rejects.toMatchObject({
    code: 'ACCESS_UNAVAILABLE',
  })
  await expect(
    FamilyShowcaseReadContext.capture(actor, {
      async read(request) {
        return {
          ...familyRosterFrame(request, [adultSubject(actor.userId)]),
          snapshotHash: 'a'.repeat(64),
        }
      },
    }),
  ).rejects.toMatchObject({ code: 'ACCESS_UNAVAILABLE' })
})

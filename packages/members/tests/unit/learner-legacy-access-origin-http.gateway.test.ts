import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearnerLegacyAccessOriginV2Scope } from '@sistemazero/core/learning-identity/legacy-access-origin-v2'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { createLearnerLegacyAccessOriginHttpGateway } from '../../src/infrastructure/gateways/learner-legacy-access-origin-http.gateway'

function fixture() {
  const base = Date.parse('2027-01-10T15:00:00Z'),
    familyId = randomUUID(),
    financialOwner = randomUUID(),
    request = {
      purpose: 'learner_legacy_access_origin_v2' as const,
      actor: { userId: randomUUID(), profileId: randomUUID(), sessionId: randomUUID() },
    },
    proof: Extract<LearnerLegacyAccessOriginV2Scope, { state: 'resolved' }> = {
      state: 'resolved',
      request,
      identity: {
        kind: 'learner_profile',
        profileId: request.actor.profileId,
        creatorAccountSnapshotId: randomUUID(),
      },
      authorizationVersion: 3,
      family: { familyId, legacyAccountId: financialOwner },
      financialOrigin: { kind: 'family_legacy', familyId, accountId: financialOwner },
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 1000).toISOString(),
    }
  let now = base
  return {
    base,
    request,
    proof,
    advance: (ms: number) => {
      now = base + ms
    },
    gateway: (fetchImpl: (url: URL, init: RequestInit) => Promise<Response>) =>
      createLearnerLegacyAccessOriginHttpGateway({
        baseUrl: 'http://auth.internal',
        internalToken: 'synthetic-private-token-only',
        clock: () => new Date(now),
        fetchImpl,
      }),
  }
}
test('gateway da origem V2 usa só endpoint privado e corpo canônico, sem role, comprador ou fallback', async () => {
  const f = fixture(),
    calls: unknown[] = [],
    source = f.gateway(async (url, init) => {
      calls.push([
        url.pathname,
        init.method,
        init.headers,
        JSON.parse(String(init.body)),
        init.cache,
      ])
      return Response.json(f.proof)
    })
  expect(await source.read(f.request)).toEqual(f.proof)
  expect(calls).toEqual([
    [
      '/auth/internal/learner-legacy-access-origin-v2',
      'POST',
      { 'content-type': 'application/json', 'x-internal-token': 'synthetic-private-token-only' },
      f.request,
      'no-store',
    ],
  ])
})
test('negação explícita é diferente de fonte inexistente/indisponível e nunca vira origem nula', async () => {
  const f = fixture()
  expect(
    await f
      .gateway(async () => Response.json({ state: 'denied', request: f.request }))
      .read(f.request),
  ).toEqual({ state: 'denied', request: f.request })
  for (const status of [201, 404, 422, 500])
    await expect(
      f.gateway(async () => Response.json({ private: 'não publicar' }, { status })).read(f.request),
    ).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
})
test('echo divergente, prazo inventado e resposta atrasada não renovam prova', async () => {
  const f = fixture()
  for (const proof of [
    {
      ...f.proof,
      request: { ...f.request, actor: { ...f.request.actor, sessionId: randomUUID() } },
    },
    { ...f.proof, validUntil: new Date(f.base + 2001).toISOString() },
    { ...f.proof, checkedAt: new Date(f.base + 500).toISOString() },
  ])
    await expect(
      f.gateway(async () => Response.json(proof)).read(f.request),
    ).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  await expect(
    f
      .gateway(async () => {
        f.advance(1000)
        return Response.json(f.proof)
      })
      .read(f.request),
  ).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  f.advance(0)
  await expect(
    f
      .gateway(async () => {
        f.advance(-1)
        return Response.json(f.proof)
      })
      .read(f.request),
  ).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
})
test('ausência de configuração recusa antes de rede e erro privado não aparece na exceção entregue ao consumidor', async () => {
  const f = fixture(),
    source = createLearnerLegacyAccessOriginHttpGateway({
      baseUrl: undefined,
      internalToken: undefined,
      clock: () => new Date(f.base),
      fetchImpl: async () => {
        throw new Error('A rede não deve ser chamada.')
      },
    })
  await expect(source.read(f.request)).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  const error = await f
    .gateway(async () => {
      throw new Error('PRIVATE_SQL_AND_TOKEN_SENTINEL')
    })
    .read(f.request)
    .then(
      () => null,
      (value: unknown) => value,
    )
  expect(error).toBeInstanceOf(LearningIdentityUnavailableError)
  expect(String(error).includes('PRIVATE_SQL_AND_TOKEN_SENTINEL')).toBe(false)
})

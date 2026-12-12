/** Synthetic private Auth responses; verifies the real HTTP gateway, not human identity. */
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  OWNED_LEARNING_PROFILE_PATH,
  OwnedLearningProfileScopeSchema,
} from '@sistemazero/core/learning-identity'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { createLearnerCertificateIdentityHttpGateway } from '../../src/infrastructure/gateways/learner-certificate-identity-http.gateway'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'

function fixture() {
  const at = Date.parse('2026-12-12T12:00:00.000Z')
  let now = at
  const clock = () => new Date(now),
    source = freeToolActorFixture({ clock, kind: 'owned_learner_profile' })
  if (source.frames.kind !== 'owned_learner_profile') throw Error('Fonte própria ausente.')
  const request = { ...source.frames.ownership.request, includeCertificateIdentity: true as const },
    proof = OwnedLearningProfileScopeSchema.parse({
      ...source.frames.ownership,
      request,
      certificateIdentity: { fullName: 'Nome privado confirmado de P', confirmed: true },
    })
  return {
    clock,
    request,
    proof,
    advance: () => {
      now = at + 2100
    },
  }
}

test('a fonte de nome próprio usa a titularidade regular explícita, sem redirect ou identidade em headers', async () => {
  const f = fixture()
  let calls = 0
  const gateway = createLearnerCertificateIdentityHttpGateway({
    baseUrl: 'http://auth.internal',
    internalToken: 'private-token',
    clock: f.clock,
    fetchImpl: async (url, init) => {
      calls++
      expect(url.pathname).toBe(OWNED_LEARNING_PROFILE_PATH)
      expect(init.redirect).toBe('error')
      expect(init.cache).toBe('no-store')
      expect(init.headers).toEqual({
        'content-type': 'application/json',
        'x-internal-token': 'private-token',
      })
      expect(JSON.parse(String(init.body))).toEqual(f.request)
      return Response.json(f.proof)
    },
  })
  expect(await gateway.readOwned(f.request)).toEqual(f.proof)
  expect(calls).toBe(1)
})

test('nome omitido, eco trocado, redirect e resposta tardia nunca viram identidade confirmada', async () => {
  for (const changed of ['missing', 'echo', 'redirect', 'late'] as const) {
    const f = fixture(),
      gateway = createLearnerCertificateIdentityHttpGateway({
        baseUrl: 'http://auth.internal',
        internalToken: 'private-token',
        clock: f.clock,
        fetchImpl: async () => {
          if (changed === 'late') f.advance()
          if (changed === 'redirect')
            return new Response(null, {
              status: 307,
              headers: { location: 'https://foreign.invalid' },
            })
          if (changed === 'missing')
            return Response.json({ ...f.proof, certificateIdentity: undefined })
          return Response.json(
            changed === 'echo'
              ? {
                  ...f.proof,
                  request: { ...f.request, actor: { ...f.request.actor, sessionId: randomUUID() } },
                }
              : f.proof,
          )
        },
      })
    await expect(gateway.readOwned(f.request)).rejects.toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
  }
})

test('sem credencial privada a fonte não consulta Auth e o pedido precisa optar pelo nome', async () => {
  const f = fixture()
  let calls = 0
  const missing = createLearnerCertificateIdentityHttpGateway({
    baseUrl: 'http://auth.internal',
    internalToken: undefined,
    clock: f.clock,
    fetchImpl: async () => {
      calls++
      return Response.json(f.proof)
    },
  })
  await expect(missing.readOwned(f.request)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
  const ready = createLearnerCertificateIdentityHttpGateway({
    baseUrl: 'http://auth.internal',
    internalToken: 'private-token',
    clock: f.clock,
    fetchImpl: async () => {
      calls++
      return Response.json(f.proof)
    },
  })
  await expect(
    ready.readOwned({ ...f.request, includeCertificateIdentity: undefined }),
  ).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  expect(calls).toBe(0)
})

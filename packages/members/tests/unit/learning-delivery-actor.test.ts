import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type OwnRegularSessionScope,
  OwnRegularSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  type LearnerStorageScopeRequest,
  type LearningDeliveryActor,
  ResolvedLearnerStorageScopeSchema,
} from '@sistemazero/core/learning-identity'
import { ResolveLearnerExecutionService } from '../../src/application/learning/resolve-learner-execution.service'
import { ResolveLearningDeliveryActorService } from '../../src/application/learning/resolve-learning-delivery-actor.service'
import { captureLearningStorageWindow } from '../../src/domain/learning/learning-storage-window'
import { createOwnRegularSessionHttpGateway } from '../../src/infrastructure/gateways/own-regular-session-http.gateway'

const base = Date.parse('2026-12-02T12:00:00Z')
function harness(kind: 'adult_account' | 'learner_profile') {
  const accountId = randomUUID(),
    creator = randomUUID(),
    familyId = randomUUID(),
    sessionId = randomUUID(),
    profileId = randomUUID(),
    actor: LearningDeliveryActor =
      kind === 'adult_account'
        ? { kind, accountId, sessionId, sessionExpiresAt: new Date(base + 5000).toISOString() }
        : {
            kind,
            actor: { userId: accountId, profileId, sessionId },
            sessionExpiresAt: new Date(base + 5000).toISOString(),
          }
  let time = base,
    version = 1,
    sourceDeadline = 1500,
    calls = 0,
    denied = false
  const clock = () => new Date(time),
    regular = createOwnRegularSessionHttpGateway({
      baseUrl: 'http://auth.test',
      internalToken: 'privado-da-prova',
      clock,
      fetchImpl: async (url, init) => {
        calls++
        expect(url.pathname).toBe('/auth/internal/own-regular-session')
        expect(init.cache).toBe('no-store')
        expect(new Headers(init.headers).get('authorization')).toBeNull()
        const request: unknown = JSON.parse(String(init.body))
        return Response.json(
          denied
            ? { state: 'denied', request }
            : {
                state: 'resolved',
                request,
                accountId,
                role: 'customer',
                userVersion: version,
                checkedAt: clock().toISOString(),
                validUntil: new Date(time + sourceDeadline).toISOString(),
              },
        )
      },
    }),
    learner = new ResolveLearnerExecutionService({
      read: async (input: LearnerStorageScopeRequest) => {
        calls++
        if (denied) return { state: 'denied', actor: input }
        return ResolvedLearnerStorageScopeSchema.parse({
          state: 'resolved',
          actor: input,
          verifiedActor: {
            kind: 'learner',
            actorId: input.userId,
            sessionId: input.sessionId,
            effectiveProfileId: input.profileId,
            familyId,
            supportCaseId: null,
            authorizationVersion: version,
          },
          identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
          authorizationVersion: version,
          checkedAt: clock().toISOString(),
          validUntil: new Date(time + sourceDeadline).toISOString(),
        })
      },
    }),
    resolver = new ResolveLearningDeliveryActorService({ learner, regular, clock })
  return {
    actor,
    accountId,
    creator,
    profileId,
    resolver,
    clock,
    calls: () => calls,
    time: (next: number) => {
      time = next
    },
    version: () => {
      version++
    },
    deny: () => {
      denied = true
    },
    deadline: (duration: number) => {
      sourceDeadline = duration
    },
  }
}

test.each([
  'adult_account',
  'learner_profile',
] as const)('entrega %s conserva o prazo da fonte e a expiração original do JWT', async (kind) => {
  const h = harness(kind),
    request = await h.resolver.resolve(h.actor),
    context = await request.storage.resolve()
  expect(context.executionWindow?.validUntil).toBe(new Date(base + 1500).toISOString())
  expect(h.calls()).toBe(1)
  if (kind === 'learner_profile') {
    expect(context).toMatchObject({
      kind,
      scope: {
        identity: { profileId: h.profileId, creatorAccountSnapshotId: h.creator },
        actor: { userId: h.accountId },
      },
    })
    expect(request.actor.accountId).toBe(h.accountId)
  } else expect(context).toMatchObject({ kind, accountId: h.accountId })
  const window = captureLearningStorageWindow(context, h.clock)
  h.time(base + 1500)
  expect(() => window.assertCurrent()).toThrow()
  h.time(base + 4500)
  h.deadline(2000)
  const renewed = await request.storage.resolve()
  expect(renewed.executionWindow?.validUntil).toBe(new Date(base + 5000).toISOString())
  h.time(base + 5000)
  expect(await request.storage.resolve().catch((error: unknown) => error)).toHaveProperty(
    'code',
    'LEARNING_IDENTITY_UNAVAILABLE',
  )
})

test.each([
  'adult_account',
  'learner_profile',
] as const)('entrega %s recusa autoridade mudada ou retirada depois da cópia externa', async (kind) => {
  const changed = harness(kind),
    request = await changed.resolver.resolve(changed.actor)
  changed.time(base + 1500)
  changed.version()
  expect(await request.storage.resolve().catch((error: unknown) => error)).toHaveProperty(
    'code',
    'LEARNING_IDENTITY_UNAVAILABLE',
  )
  const denied = harness(kind),
    other = await denied.resolver.resolve(denied.actor)
  denied.time(base + 1500)
  denied.deny()
  expect(await other.storage.resolve().catch((error: unknown) => error)).toBeInstanceOf(
    ForbiddenError,
  )
})

test('entrega regular sem fonte configurada e relógio inválido não inicia HTTP', async () => {
  for (const baseUrl of [undefined, 'http://auth.test']) {
    const gateway = createOwnRegularSessionHttpGateway({
      baseUrl,
      internalToken: undefined,
      clock: () => new Date(base),
      fetchImpl: async () => {
        throw new Error('Não deveria chamar HTTP sem fonte configurada.')
      },
    })
    expect(
      await gateway
        .read({
          purpose: 'own_regular_session',
          actor: { userId: randomUUID(), sessionId: randomUUID() },
        })
        .catch((error: unknown) => error),
    ).toHaveProperty('code', 'LEARNING_IDENTITY_UNAVAILABLE')
  }
  const h = harness('adult_account')
  h.time(NaN)
  expect(await h.resolver.resolve(h.actor).catch((error: unknown) => error)).toHaveProperty(
    'code',
    'LEARNING_IDENTITY_UNAVAILABLE',
  )
  expect(h.calls()).toBe(0)
})

test('fonte regular nega eco trocado, prova futura, vencida, relógio em recuo e resposta sem contrato', async () => {
  for (const invalid of [
    'actor',
    'session',
    'future',
    'expired',
    'rollback',
    'malformed',
  ] as const) {
    let now = base
    const request = {
        purpose: 'own_regular_session' as const,
        actor: { userId: randomUUID(), sessionId: randomUUID() },
      },
      proof: OwnRegularSessionScope = OwnRegularSessionScopeSchema.parse({
        state: 'resolved',
        request,
        accountId: request.actor.userId,
        role: 'customer',
        userVersion: 1,
        checkedAt: new Date(base).toISOString(),
        validUntil: new Date(base + 1000).toISOString(),
      }),
      gateway = createOwnRegularSessionHttpGateway({
        baseUrl: 'http://auth.test',
        internalToken: 'privado-da-prova',
        clock: () => new Date(now),
        fetchImpl: async () => {
          if (invalid === 'rollback') now--
          if (invalid === 'expired') now += 1000
          if (invalid === 'malformed') return Response.json({ state: 'resolved' })
          if (invalid === 'actor')
            return Response.json({
              state: 'denied',
              request: { ...request, actor: { ...request.actor, userId: randomUUID() } },
            })
          if (invalid === 'session')
            return Response.json({
              ...proof,
              request: { ...request, actor: { ...request.actor, sessionId: randomUUID() } },
            })
          if (invalid === 'future')
            return Response.json({ ...proof, checkedAt: new Date(base + 1).toISOString() })
          return Response.json(proof)
        },
      })
    expect(await gateway.read(request).catch((error: unknown) => error)).toHaveProperty(
      'code',
      'LEARNING_IDENTITY_UNAVAILABLE',
    )
  }
})

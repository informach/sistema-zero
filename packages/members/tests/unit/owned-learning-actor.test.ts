import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearningDeliveryActorSchema,
  LearningEventDeliveryLifecycleRequestSchema,
  OWNED_LEARNING_PROFILE_PATH,
  OWNED_LEARNING_PROFILE_SOURCE,
  OwnedLearningProfileRequestSchema,
} from '@sistemazero/core/learning-identity'
import { currentLearningStorageContext } from '@sistemazero/core/learning-identity/current-actor'
import { sha256Hex } from '@sistemazero/core/security'
import { LearningOwnIdentityService } from '../../src/application/learning/learning-own-identity.service'
import { ResolveLearningDeliveryActorService } from '../../src/application/learning/resolve-learning-delivery-actor.service'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { createCurrentLearningActorHttpGateway } from '../../src/infrastructure/gateways/current-learning-actor-http.gateway'

/** HTTP Auth records are synthetic; the current actor and ownership parsers are native. */
function fixture(leaseMs = 1000) {
  const accountId = randomUUID(),
    profileId = randomUUID(),
    creatorId = randomUUID(),
    sessionId = randomUUID(),
    familyId = randomUUID(),
    at = Date.parse('2026-12-12T12:00:00.000Z')
  let offset = 0,
    ownershipVersion = 1,
    calls = 0
  const clock = () => new Date(at + offset)
  const identity = {
    kind: 'learner_profile' as const,
    profileId,
    creatorAccountSnapshotId: creatorId,
  }
  const birth = '2019-01-01T00:00:00.654321Z'
  const actor = LearningDeliveryActorSchema.parse({
    kind: 'owned_learner_profile',
    accountId,
    profileId,
    sessionId,
    sessionExpiresAt: new Date(at + 10_000).toISOString(),
  })
  const currentActors = createCurrentLearningActorHttpGateway({
    baseUrl: 'http://synthetic-auth.invalid',
    internalToken: 'synthetic-owned-actor-token',
    clock,
    fetchImpl: async (url, init) => {
      calls++
      expect(new Headers(init.headers).get('x-consumer-id')).toBe('members')
      expect(new Headers(init.headers).has('authorization')).toBe(false)
      const checkedAt = clock().toISOString(),
        validUntil = new Date(clock().getTime() + leaseMs).toISOString()
      const body: unknown = JSON.parse(String(init.body))
      if (url.pathname === OWNED_LEARNING_PROFILE_PATH) {
        const request = OwnedLearningProfileRequestSchema.parse(body)
        return Response.json({
          source: OWNED_LEARNING_PROFILE_SOURCE,
          state: 'resolved',
          request,
          session: {
            state: 'resolved',
            request: {
              purpose: 'own_regular_session',
              ...(request.includeFamilyMembership ? { includeFamilyMembership: true } : {}),
              actor: { userId: accountId, sessionId },
            },
            accountId,
            ...(request.includeFamilyMembership
              ? {
                  familyMembership: {
                    source: 'auth-family-adult-membership-v1',
                    accountId,
                    memberships: [],
                  },
                }
              : {}),
            role: 'customer',
            userVersion: 2,
            checkedAt,
            validUntil,
          },
          identity,
          ownershipVersion,
          profileAgeVersion: 3,
          familyDependency: {
            state: 'known',
            profileId,
            familyId,
            profileAgeVersion: 3,
            dependentUntil: '2025-01-01T03:00:00.000Z',
          },
          adultSince: '2018-01-01T03:00:00.000Z',
          authCreatedAtUTC6: birth,
          checkedAt,
          validUntil,
        })
      }
      expect(url.pathname).toBe('/auth/internal/learning-event-delivery-lifecycle')
      const request = LearningEventDeliveryLifecycleRequestSchema.parse(body)
      const records = [
        {
          kind: 'learner_profile',
          profileId,
          profile: {
            profileId,
            creatorAccountSnapshotId: creatorId,
            status: 'active',
            admissionState: 'ready',
            detailsVersion: 1,
            createdAt: birth,
            custody: { kind: 'family_account', familyId },
            registrationKind: 'custody',
          },
        },
      ]
      return Response.json({
        source: 'auth-learning-event-delivery-lifecycle-v1',
        request,
        records,
        checkedAt,
        validUntil,
        snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle({ request, records })),
      })
    },
  })
  const regular = {
    read: async () => {
      throw new Error('The owner proof already contains its own regular session')
    },
  }
  const resolver = new ResolveLearningDeliveryActorService({
    learner: {
      resolve: async () => {
        throw new Error('An owned regular profile cannot use a Kids session')
      },
    },
    regular,
    currentActors,
    clock,
  })
  return {
    actor,
    accountId,
    profileId,
    identity,
    clock,
    resolver,
    currentActors,
    regular,
    calls: () => calls,
    advance: (ms: number) => {
      offset += ms
    },
    changeOwnerVersion: () => {
      ownershipVersion++
    },
  }
}

test('financial facts are per operation and reuse the ownership RPC without affecting concurrent recovery', async () => {
  const f = fixture(),
    [licensed, recovery] = await Promise.all([
      f.currentActors.resolve(f.actor, undefined, { includeFamilyMembership: true }),
      f.currentActors.resolve(f.actor),
    ])
  expect(licensed.familyMembership).toEqual({
    source: 'auth-family-adult-membership-v1',
    accountId: f.accountId,
    memberships: [],
  })
  expect(recovery.familyMembership).toBeUndefined()
  expect(licensed.identity).toEqual(recovery.identity)
  expect(f.calls()).toBe(4)
})

test('a regular owner studies on the original physical profile without a Kids actor or a second regular RPC', async () => {
  const f = fixture(),
    request = await f.resolver.resolve(f.actor)
  expect(request.actor).toMatchObject({
    userId: f.profileId,
    accountId: f.accountId,
    privileged: false,
  })
  const own = await new LearningOwnIdentityService({ regular: f.regular, clock: f.clock }).resolve(
    request,
  )
  expect(own.sessionKind).toBe('regular_profile')
  expect(own.context).toMatchObject({
    kind: 'owned_learner_profile',
    scope: { identity: f.identity },
  })
  expect(own.authority).toMatchObject({
    actor: { userId: f.accountId },
    subject: { kind: 'learner_profile', profileId: f.profileId },
    sessionKind: 'regular_profile',
  })
  expect(f.calls()).toBe(2)
})

test('a changed ownership version cannot authorize a delayed delivery with the previous identity seal', async () => {
  const f = fixture(),
    request = await f.resolver.resolve(f.actor)
  f.advance(1000)
  f.changeOwnerVersion()
  await expect(request.storage.resolve()).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
})

test('a frozen wall clock cannot keep the cached ownership proof after its physical lease', async () => {
  const f = fixture(150),
    request = await f.resolver.resolve(f.actor)
  expect(f.calls()).toBe(2)
  await new Promise((resolve) => setTimeout(resolve, 200))
  await request.storage.resolve()
  expect(f.calls()).toBe(4)
})

test('refreshing storage cannot revive a previously captured own identity on a frozen wall clock', async () => {
  const f = fixture(150),
    request = await f.resolver.resolve(f.actor),
    own = await new LearningOwnIdentityService({ regular: f.regular, clock: f.clock }).resolve(
      request,
    )
  await new Promise((resolve) => setTimeout(resolve, 200))
  await request.storage.resolve()
  expect(f.calls()).toBe(4)
  expect(() => own.assertCurrent()).toThrow(LearningIdentityUnavailableError)
})

test('an ownership DTO cannot borrow the nominal clock and proof of another profile', async () => {
  const first = fixture(),
    second = fixture(),
    proof = await first.currentActors.resolve(first.actor),
    other = await second.currentActors.resolve(second.actor)
  if (other.frames.kind !== 'owned_learner_profile')
    throw new Error('Titularidade declarada ausente.')
  const captured = {
    context: currentLearningStorageContext(other),
    currentActor: proof,
    assertCurrent: () => proof.assertCurrent(),
    remainingMs: () => proof.remainingMs,
  }
  await expect(
    new LearningOwnIdentityService({ regular: second.regular, clock: second.clock }).resolve({
      actor: {
        userId: second.profileId,
        accountId: second.accountId,
        regularSessionId: other.frames.ownership.request.actor.sessionId,
        privileged: false,
      },
      storage: { resolve: async () => captured.context, capture: async () => captured },
    }),
  ).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
})

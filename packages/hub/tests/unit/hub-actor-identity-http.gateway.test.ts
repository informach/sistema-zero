import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  OwnRegularSessionRequestSchema,
  OwnRegularSessionScopeSchema,
} from '@sistemazero/core/account-session'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearnerStorageScopeRequestSchema,
  LearnerStorageScopeSchema,
  LearningDeliveryActorSchema,
  LearningEventDeliveryLifecycleRequestSchema,
  LearningEventDeliveryLifecycleSchema,
  OWNED_LEARNING_PROFILE_SOURCE,
  OwnedLearningProfileRequestSchema,
} from '@sistemazero/core/learning-identity'
import {
  LearnerLegacyAccessOriginV2RequestSchema,
  LearnerLegacyAccessOriginV2ScopeSchema,
} from '@sistemazero/core/learning-identity/legacy-access-origin-v2'
import { sha256Hex } from '@sistemazero/core/security'
import {
  HubActorIdentityDeniedError,
  HubActorIdentityUnavailableError,
} from '../../src/domain/identity/hub-actor-identity'
import { createHubActorIdentityHttpGateway } from '../../src/infrastructure/gateways/hub-actor-identity-http.gateway'

const base = Date.parse('2026-12-02T12:00:00Z')
function fixture() {
  const ids = {
      adult: randomUUID(),
      profile: randomUUID(),
      creator: randomUUID(),
      authorizer: randomUUID(),
      financial: randomUUID(),
      family: randomUUID(),
      sid: randomUUID(),
    },
    calls: { path: string; body: unknown; init: RequestInit }[] = []
  let time = base,
    version = 1,
    role: 'staff' | 'customer' = 'staff',
    legacy = false,
    unproven = false,
    financial: string | null = ids.financial,
    status = 200,
    duration = 2000,
    denied = false
  let mutate: (path: string, body: unknown) => unknown = (_path, body) => body
  let held: string | null = null
  const gate = Promise.withResolvers<void>()
  const clock = () => new Date(time),
    instant = () => clock().toISOString(),
    until = () => new Date(time + duration).toISOString(),
    generation = '2026-11-29T00:00:00.123456Z'
  const child = LearningDeliveryActorSchema.parse({
      kind: 'learner_profile',
      actor: { userId: ids.authorizer, profileId: ids.profile, sessionId: ids.sid },
      sessionExpiresAt: new Date(base + 60_000).toISOString(),
    }),
    adult = LearningDeliveryActorSchema.parse({
      kind: 'adult_account',
      accountId: ids.adult,
      sessionId: ids.sid,
      sessionExpiresAt: new Date(base + 60_000).toISOString(),
    })
  const source = createHubActorIdentityHttpGateway({
    baseUrl: 'http://auth.local',
    internalToken: 'private-test-token',
    clock,
    fetchImpl: async (url, init) => {
      const path = url.pathname,
        body: unknown = typeof init.body === 'string' ? JSON.parse(init.body) : null
      calls.push({ path, body, init })
      let reply: unknown
      if (path.endsWith('/own-regular-session')) {
        const request = OwnRegularSessionRequestSchema.parse(body)
        reply = OwnRegularSessionScopeSchema.parse(
          denied
            ? { state: 'denied', request }
            : {
                state: 'resolved',
                request,
                accountId: request.actor.userId,
                role,
                userVersion: version,
                checkedAt: instant(),
                validUntil: until(),
              },
        )
      } else if (path.endsWith('/owned-learning-profile')) {
        const request = OwnedLearningProfileRequestSchema.parse(body)
        reply = denied
          ? { source: OWNED_LEARNING_PROFILE_SOURCE, state: 'denied', request }
          : {
              source: OWNED_LEARNING_PROFILE_SOURCE,
              state: 'resolved',
              request,
              session: {
                state: 'resolved',
                request: {
                  purpose: 'own_regular_session',
                  actor: { userId: ids.adult, sessionId: ids.sid },
                },
                accountId: ids.adult,
                role,
                userVersion: version,
                checkedAt: instant(),
                validUntil: until(),
              },
              identity: {
                kind: 'learner_profile',
                profileId: ids.profile,
                creatorAccountSnapshotId: ids.creator,
              },
              ownershipVersion: version,
              profileAgeVersion: version,
              familyDependency: {
                state: 'known',
                profileId: ids.profile,
                familyId: ids.family,
                profileAgeVersion: version,
                dependentUntil: '2025-01-01T03:00:00.000Z',
              },
              adultSince: '2018-01-01T03:00:00.000Z',
              authCreatedAtUTC6: generation,
              checkedAt: instant(),
              validUntil: until(),
            }
      } else if (path.endsWith('/learner-storage')) {
        const actor = LearnerStorageScopeRequestSchema.parse(body)
        reply = LearnerStorageScopeSchema.parse(
          denied
            ? { state: 'denied', actor }
            : {
                state: 'resolved',
                actor,
                verifiedActor: {
                  actorId: actor.userId,
                  sessionId: actor.sessionId,
                  familyId: legacy ? null : ids.family,
                  kind: 'learner',
                  effectiveProfileId: actor.profileId,
                  supportCaseId: null,
                  authorizationVersion: version,
                },
                identity: {
                  kind: 'learner_profile',
                  profileId: actor.profileId,
                  creatorAccountSnapshotId: ids.creator,
                },
                authorizationVersion: version,
                checkedAt: instant(),
                validUntil: until(),
              },
        )
      } else if (path.endsWith('/learner-legacy-access-origin-v2')) {
        const request = LearnerLegacyAccessOriginV2RequestSchema.parse(body)
        reply = LearnerLegacyAccessOriginV2ScopeSchema.parse(
          denied
            ? { state: 'denied', request }
            : {
                state: 'resolved',
                request,
                identity: {
                  kind: 'learner_profile',
                  profileId: ids.profile,
                  creatorAccountSnapshotId: ids.creator,
                },
                authorizationVersion: version,
                family: legacy ? null : { familyId: ids.family, legacyAccountId: financial },
                financialOrigin: legacy
                  ? { kind: 'legacy_private', accountId: ids.creator }
                  : { kind: 'family_legacy', familyId: ids.family, accountId: financial },
                checkedAt: instant(),
                validUntil: until(),
              },
        )
      } else if (path.endsWith('/learning-event-delivery-lifecycle')) {
        const request = LearningEventDeliveryLifecycleRequestSchema.parse(body),
          records = request.subjects.map((subject) =>
            subject.kind === 'adult_account'
              ? {
                  kind: 'adult_account' as const,
                  accountId: subject.accountId,
                  account: { active: !denied, createdAt: generation },
                }
              : {
                  kind: 'learner_profile' as const,
                  profileId: subject.profileId,
                  profile: {
                    profileId: subject.profileId,
                    creatorAccountSnapshotId: ids.creator,
                    status: 'active',
                    admissionState: 'ready',
                    detailsVersion: 1,
                    createdAt: generation,
                    custody: legacy ? null : { kind: 'family_account', familyId: ids.family },
                    registrationKind: unproven ? 'unproven' : legacy ? 'legacy_private' : 'custody',
                  },
                },
          )
        reply = LearningEventDeliveryLifecycleSchema.parse({
          source: 'auth-learning-event-delivery-lifecycle-v1',
          request,
          records,
          checkedAt: instant(),
          validUntil: until(),
          snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle({ request, records })),
        })
      } else throw new Error('Endpoint inesperado')
      if (path === held) await gate.promise
      return Response.json(mutate(path, reply), { status })
    },
  })
  return {
    ids,
    calls,
    get child() {
      if (child.kind !== 'learner_profile') throw new Error('Fixture infantil incompleta.')
      return legacy
        ? LearningDeliveryActorSchema.parse({
            ...child,
            actor: { ...child.actor, userId: ids.creator },
          })
        : child
    },
    adult,
    source,
    clock,
    setTime: (at: number) => {
      time = at
    },
    setVersion: (value: number) => {
      version = value
    },
    setRole: (value: typeof role) => {
      role = value
    },
    setLegacy: () => {
      legacy = true
    },
    setUnproven: () => {
      unproven = true
      legacy = true
    },
    setFinancial: (value: string | null) => {
      financial = value
    },
    setStatus: (value: number) => {
      status = value
    },
    setDuration: (value: number) => {
      duration = value
    },
    deny: () => {
      denied = true
    },
    mutate: (callback: typeof mutate) => {
      mutate = callback
    },
    hold: (path: string) => {
      held = path
    },
    release: () => gate.resolve(),
  }
}

test('titular regular mantém o perfil histórico e seu papel adulto, sem herdar a família anterior', async () => {
  const f = fixture()
  f.setRole('customer')
  const actor = LearningDeliveryActorSchema.parse({
    kind: 'owned_learner_profile',
    accountId: f.ids.adult,
    profileId: f.ids.profile,
    sessionId: f.ids.sid,
    sessionExpiresAt: new Date(base + 60_000).toISOString(),
  })
  const current = await f.source.resolve(actor)
  expect(current.kind).toBe('owned_learner_profile')
  expect(current.identity).toEqual({
    kind: 'learner_profile',
    profileId: f.ids.profile,
    creatorAccountSnapshotId: f.ids.creator,
  })
  expect(current.authorizerAccountId).toBe(f.ids.adult)
  expect(current.currentRole).toBe('customer')
  expect(current.custody).toBeNull()
  expect(current.financialOrigin).toEqual({
    state: 'known',
    accountId: f.ids.adult,
    familyId: null,
  })
  expect(f.calls).toHaveLength(2)
  for (const call of f.calls)
    expect(new Headers(call.init.headers).get('x-consumer-id')).toBe('hub')
})

test('adulto: sessão própria atual e ciclo factual, sem papel do header nem Bearer', async () => {
  const f = fixture(),
    context = await f.source.resolve(f.adult)
  expect(context.identity).toEqual({ kind: 'adult_account', accountId: f.ids.adult })
  expect(context.currentRole).toBe('staff')
  expect(context.financialOrigin).toEqual({
    state: 'known',
    accountId: f.ids.adult,
    familyId: null,
  })
  expect(f.calls).toHaveLength(2)
  for (const call of f.calls) {
    expect(call.init.method).toBe('POST')
    expect(call.init.cache).toBe('no-store')
    const headers = new Headers(call.init.headers)
    expect(headers.get('authorization')).toBeNull()
    expect(headers.get('x-internal-token')).toBe('private-test-token')
  }
  expect(Object.isFrozen(context.frames)).toBe(true)
  expect(context.frameHash).toBe(sha256Hex(canonicalJson(context.frames)))
})
test('criança: A/P/B/C distintos, papel aluno, família/versão coerentes e sem fallback financeiro', async () => {
  const f = fixture(),
    context = await f.source.resolve(f.child)
  expect(context.identity).toEqual({
    kind: 'learner_profile',
    profileId: f.ids.profile,
    creatorAccountSnapshotId: f.ids.creator,
  })
  expect(context.authorizerAccountId).toBe(f.ids.authorizer)
  expect(context.currentRole).toBe('aluno')
  expect(context.financialOrigin).toEqual({
    state: 'known',
    accountId: f.ids.financial,
    familyId: f.ids.family,
  })
  expect(context.authorizationVersion).toBe(1)
  expect(f.calls).toHaveLength(3)
  expect(Reflect.set(context.frames, 'lifecycle', null)).toBe(false)
  const absent = fixture()
  absent.setFinancial(null)
  expect((await absent.source.resolve(absent.child)).financialOrigin.accountId).toBeNull()
  const down = fixture()
  down.setStatus(503)
  await expect(down.source.resolve(down.child)).rejects.toBeInstanceOf(
    HubActorIdentityUnavailableError,
  )
})
test('custodyNULL só aceita registro privado atual confirmado, jamais unproven', async () => {
  const legacy = fixture()
  legacy.setLegacy()
  const context = await legacy.source.resolve(legacy.child)
  expect(context.custody).toBeNull()
  expect(context.registrationKind).toBe('legacy_private')
  expect(context.financialOrigin).toEqual({
    state: 'known',
    accountId: legacy.ids.creator,
    familyId: null,
  })
  expect(context.financialOrigin).toEqual({
    state: 'known',
    accountId: legacy.ids.creator,
    familyId: null,
  })
  const unknown = fixture()
  unknown.setUnproven()
  await expect(unknown.source.resolve(unknown.child)).rejects.toBeInstanceOf(
    HubActorIdentityDeniedError,
  )
})
test('recusa factual é403 conceitual; eco/hash/família/versão adulterados são indisponibilidade', async () => {
  const denied = fixture()
  denied.deny()
  await expect(denied.source.resolve(denied.adult)).rejects.toBeInstanceOf(
    HubActorIdentityDeniedError,
  )
  await expect(denied.source.resolve(denied.child)).rejects.toBeInstanceOf(
    HubActorIdentityDeniedError,
  )
  for (const mode of ['hash', 'echo', 'family', 'version', 'denied_echo'] as const) {
    const f = fixture()
    f.mutate((path, reply) => {
      if (mode === 'hash' && path.endsWith('/learning-event-delivery-lifecycle'))
        return {
          ...LearningEventDeliveryLifecycleSchema.parse(reply),
          snapshotHash: '0'.repeat(64),
        }
      if (mode === 'denied_echo' && path.endsWith('/learner-storage')) {
        const frame = LearnerStorageScopeSchema.parse(reply)
        return { state: 'denied', actor: { ...frame.actor, sessionId: randomUUID() } }
      }
      if (mode === 'echo' && path.endsWith('/learner-storage')) {
        const frame = LearnerStorageScopeSchema.parse(reply)
        if (frame.state === 'resolved')
          return {
            ...frame,
            actor: { ...frame.actor, sessionId: randomUUID() },
            verifiedActor: { ...frame.verifiedActor, sessionId: randomUUID() },
          }
      }
      if (
        (mode === 'family' || mode === 'version') &&
        path.endsWith('/learner-legacy-access-origin-v2')
      ) {
        const frame = LearnerLegacyAccessOriginV2ScopeSchema.parse(reply)
        if (frame.state === 'resolved')
          return {
            ...frame,
            ...(mode === 'family'
              ? { family: { familyId: randomUUID(), legacyAccountId: f.ids.financial } }
              : { authorizationVersion: 2 }),
          }
      }
      return reply
    })
    await expect(f.source.resolve(f.child)).rejects.toBeInstanceOf(HubActorIdentityUnavailableError)
  }
})
test('fontes iniciam em paralelo; JWT vence durante a rede e não há captura renovada', async () => {
  const f = fixture()
  f.hold('/auth/internal/learner-storage')
  const actor = LearningDeliveryActorSchema.parse({
      ...f.child,
      sessionExpiresAt: new Date(base + 100).toISOString(),
    }),
    pending = f.source.resolve(actor)
  const result = pending.then(
    () => null,
    (error) => error,
  )
  expect(f.calls).toHaveLength(3)
  f.setTime(base + 101)
  f.release()
  expect(await result).toBeInstanceOf(HubActorIdentityUnavailableError)
})
test('recaptura conserva o menor prazo e sela mudanças; relógio que volta fecha a operação para sempre', async () => {
  const f = fixture()
  f.setDuration(100)
  const original = await f.source.resolve(f.child)
  f.setTime(base + 50)
  f.setDuration(2000)
  const again = await original.recapture()
  expect(again.validUntil).toBe(new Date(base + 100).toISOString())
  f.setTime(base + 49)
  expect(() => again.assertCurrent()).toThrow(HubActorIdentityUnavailableError)
  f.setTime(base + 60)
  const count = f.calls.length
  await expect(original.recapture()).rejects.toBeInstanceOf(HubActorIdentityUnavailableError)
  expect(f.calls).toHaveLength(count)
  expect(original.closed).toBe(true)
  const changed = fixture(),
    context = await changed.source.resolve(changed.child)
  changed.setVersion(2)
  await expect(context.recapture()).rejects.toBeInstanceOf(HubActorIdentityUnavailableError)
  expect(context.closed).toBe(true)
})
test('sem URL/token ou corpo inválido não existe identidade; entrada expirada nem consulta Auth', async () => {
  const f = fixture()
  for (const config of [
    { baseUrl: undefined, internalToken: 'token' },
    { baseUrl: 'http://auth.local', internalToken: undefined },
  ]) {
    const source = createHubActorIdentityHttpGateway({ ...config, clock: f.clock })
    await expect(source.resolve(f.adult)).rejects.toBeInstanceOf(HubActorIdentityUnavailableError)
  }
  f.mutate(() => ({ state: 'resolved', role: 'superadmin' }))
  await expect(f.source.resolve(f.adult)).rejects.toBeInstanceOf(HubActorIdentityUnavailableError)
  const expired = fixture()
  await expect(
    expired.source.resolve(
      LearningDeliveryActorSchema.parse({
        ...expired.adult,
        sessionExpiresAt: new Date(base).toISOString(),
      }),
    ),
  ).rejects.toBeInstanceOf(HubActorIdentityUnavailableError)
  expect(expired.calls).toHaveLength(0)
})

test('negação factual já observada encerra403 sem aguardar a terceira fonte tardia', async () => {
  const f = fixture()
  f.deny()
  f.hold('/auth/internal/learning-event-delivery-lifecycle')
  const pending = f.source.resolve(f.child).then(
    () => null,
    (error) => error,
  )
  expect(f.calls).toHaveLength(3)
  // Barreira de tarefas: as respostas JSON imediatas e suas microtasks terminam antes da fonte retida.
  await new Promise<void>((resolve) => setImmediate(resolve))
  expect(
    f.calls.find((call) => call.path.endsWith('/learning-event-delivery-lifecycle'))?.init.signal
      ?.aborted,
  ).toBe(true)
  f.setTime(base + 2001)
  f.release()
  expect(await pending).toBeInstanceOf(HubActorIdentityDeniedError)
})

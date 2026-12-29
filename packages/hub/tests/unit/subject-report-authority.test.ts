import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { HubSubjectReportRequestSchema } from '@sistemazero/core/hub-subject-report'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleRequestSchema,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  HubActorIdentityDeniedError,
  HubActorIdentityUnavailableError,
} from '../../src/domain/identity/hub-actor-identity'
import { hubSubjectSnapshot } from '../../src/domain/identity/hub-general-context'
import { createHubSubjectReportAuthority } from '../../src/infrastructure/gateways/subject-report-authority-http.gateway'
import { hubGeneralIdentityFixture } from '../support/hub-general-identity-fixture'

function fixture(role: 'admin' | 'staff' | 'customer' = 'admin') {
  const f = hubGeneralIdentityFixture(),
    admin = f.adult(role),
    child = f.child()
  if (admin.actor.kind !== 'adult_account' || admin.frames.kind !== 'adult_account')
    throw new Error('fixture')
  const window = {
    checkedAt: new Date(f.started).toISOString(),
    validUntil: new Date(f.started + 1000).toISOString(),
  }
  const request = HubSubjectReportRequestSchema.parse({
    purpose: 'team_tool_usage',
    operationId: randomUUID(),
    subject: hubSubjectSnapshot(child),
    window,
    actor: {
      userId: admin.actor.accountId,
      sessionId: admin.actor.sessionId,
      jwtExpiresAt: admin.actor.sessionExpiresAt,
    },
    operator: admin.frames.session,
    query: { kind: 'activity' },
  })
  const guardian = {
    actor: { userId: f.authorizer, sessionId: randomUUID() },
    profileId: f.same,
    permission: 'read_progress',
    allowed: true,
    authorizationVersion: 2,
    validUntil: window.validUntil,
  }
  const parent = HubSubjectReportRequestSchema.parse({
    purpose: 'guardian_read_progress',
    operationId: randomUUID(),
    subject: hubSubjectSnapshot(child),
    window,
    guardian,
    query: {
      kind: 'showcase',
      from: new Date(f.started - 86400000).toISOString(),
      to: new Date(f.started).toISOString(),
      after: null,
      limit: 20,
    },
  })
  function lifecycle(input: unknown) {
    const expected = LearningEventDeliveryLifecycleRequestSchema.parse(input)
    const raw = LearningEventDeliveryLifecycleSchema.parse({
      ...child.frames.lifecycle,
      request: expected,
    })
    return { ...raw, snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle(raw)) }
  }
  const actors = { resolve: async () => admin }
  return { ...f, admin, actors, request, parent, guardian, lifecycle }
}
test('admin e alvo factual não precisam de Study do alvo nem da conta criadora ativa', async () => {
  const f = fixture()
  const authority = createHubSubjectReportAuthority({
    actors: f.actors,
    baseUrl: 'http://auth',
    internalToken: 'private',
    clock: f.clock,
    fetchImpl: async (url, init) => {
      expect(url.pathname).toBe('/auth/internal/learning-event-delivery-lifecycle')
      expect(init.redirect).toBe('error')
      expect(new Headers(init.headers).has('authorization')).toBe(false)
      return Response.json(f.lifecycle(JSON.parse(String(init.body))))
    },
  })
  const scope = await authority.authorize(f.request)
  expect(scope.subject.creatorAccountSnapshotId).toBe(f.creator)
  expect(scope.authorizerAccountId).toBe(f.same)
  expect(scope.validUntil).toBe(f.request.window.validUntil)
  f.setTime(f.started + 1000)
  expect(() => scope.assertCurrent()).toThrow(HubActorIdentityUnavailableError)
  f.setTime(f.started)
  expect(() => scope.assertCurrent()).toThrow(HubActorIdentityUnavailableError)
})
test('guardião atual é revalidado por read_progress e mudança de versão não é readotada', async () => {
  const f = fixture(),
    paths: string[] = []
  const authority = createHubSubjectReportAuthority({
    actors: f.actors,
    baseUrl: 'http://auth',
    internalToken: 'private',
    clock: f.clock,
    fetchImpl: async (url) => {
      paths.push(url.pathname)
      return Response.json({ ...f.guardian, authorizationVersion: 3 })
    },
  })
  const error = await authority.authorize(f.parent).then(
    () => null,
    (error) => error,
  )
  expect(error).toBeInstanceOf(HubActorIdentityDeniedError)
  expect(paths).toEqual(['/auth/internal/guardian-authorization'])
})
test('prazo original vencido durante a fonte não ganha novo budget', async () => {
  const f = fixture()
  const authority = createHubSubjectReportAuthority({
    actors: f.actors,
    baseUrl: 'http://auth',
    internalToken: 'private',
    clock: f.clock,
    fetchImpl: async (_url, init) => {
      f.setTime(f.started + 1000)
      return Response.json(f.lifecycle(JSON.parse(String(init.body))))
    },
  })
  expect(
    await authority.authorize(f.request).then(
      () => null,
      (error) => error,
    ),
  ).toBeInstanceOf(HubActorIdentityUnavailableError)
})
test('geração diferente de criança com mesmo UUID recusa o alvo', async () => {
  const f = fixture()
  const input = HubSubjectReportRequestSchema.parse({
    ...f.request,
    subject: { ...f.request.subject, subjectCreatedAt: '2025-01-01T00:00:00.123456Z' },
  })
  const authority = createHubSubjectReportAuthority({
    actors: f.actors,
    baseUrl: 'http://auth',
    internalToken: 'private',
    clock: f.clock,
    fetchImpl: async (_url, init) => Response.json(f.lifecycle(JSON.parse(String(init.body)))),
  })
  expect(
    await authority.authorize(input).then(
      () => null,
      (error) => error,
    ),
  ).toBeInstanceOf(HubActorIdentityDeniedError)
})
test('staff atual consulta só uso e papel removido não é sustentado pela prova antiga', async () => {
  const f = fixture('staff')
  const authority = createHubSubjectReportAuthority({
    actors: f.actors,
    baseUrl: 'http://auth',
    internalToken: 'private',
    clock: f.clock,
    fetchImpl: async (_url, init) => Response.json(f.lifecycle(JSON.parse(String(init.body)))),
  })
  expect((await authority.authorize(f.request)).request.purpose).toBe('team_tool_usage')
  f.actors.resolve = async () => f.adult('customer')
  expect(
    await authority.authorize(f.request).then(
      () => null,
      (error) => error,
    ),
  ).toBeInstanceOf(HubActorIdentityDeniedError)
})
test('redirect real não encaminha corpo parental/SID/token à segunda destinação', async () => {
  const f = fixture()
  let destinationCalls = 0
  const destination = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch: () => {
      destinationCalls++
      return Response.json(f.guardian)
    },
  })
  const source = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch: () => Response.redirect(`http://127.0.0.1:${destination.port}/capture`, 307),
  })
  try {
    const authority = createHubSubjectReportAuthority({
      actors: f.actors,
      baseUrl: `http://127.0.0.1:${source.port}`,
      internalToken: 'private',
      clock: f.clock,
    })
    expect(
      await authority.authorize(f.parent).then(
        () => null,
        (error) => error,
      ),
    ).toBeInstanceOf(HubActorIdentityUnavailableError)
    expect(destinationCalls).toBe(0)
  } finally {
    source.stop(true)
    destination.stop(true)
  }
})

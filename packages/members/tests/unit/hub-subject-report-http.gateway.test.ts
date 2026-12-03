import { expect, test } from 'bun:test'
import { HubSubjectReportRequestSchema } from '@sistemazero/core/hub-subject-report'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { createHubSubjectReportHttpGateway } from '../../src/infrastructure/gateways/hub-subject-report-http.gateway'
import { adminLearningInspectionFixture } from '../fakes/admin-learning-inspection'

function fixture() {
  const f = adminLearningInspectionFixture(),
    subject = f.frame.request.subject
  if (subject.kind !== 'learner_profile') throw new Error('Fixture infantil esperada')
  const request = HubSubjectReportRequestSchema.parse({
    purpose: 'team_tool_usage',
    operationId: f.frame.request.operationId,
    subject: {
      subjectKind: 'learner_profile',
      subjectId: subject.profileId,
      creatorAccountSnapshotId: f.creator,
      subjectCreatedAt: '2020-01-01T00:00:00.123456Z',
    },
    actor: f.frame.request.actor,
    operator: f.frame.operator,
    window: { checkedAt: f.frame.startedAt, validUntil: f.frame.operator.validUntil },
    query: { kind: 'activity' },
  })
  const result = {
    kind: 'activity',
    legacyState: 'known',
    clubThreads: 0,
    clubComments: 0,
    lastClubActivityAt: null,
    showcasePublished: 0,
    showcasePlays: 0,
    lastShowcaseAt: null,
  }
  return { ...f, request, result }
}

test('recibo remoto estreita a janela e o checkpoint original continua obrigatório', async () => {
  const f = fixture(),
    until = f.at + 150
  let originalCalls = 0
  const gateway = createHubSubjectReportHttpGateway({
    baseUrl: 'http://hub.test',
    hmacSecret: 'test-only',
    clock: f.clock,
    fetchImpl: async (_url, init) => {
      expect(init.redirect).toBe('error')
      expect(init.headers).not.toHaveProperty('authorization')
      return Response.json({
        request: f.request,
        checkedAt: f.clock().toISOString(),
        validUntil: new Date(until).toISOString(),
        result: f.result,
      })
    },
  })
  const receipt = await gateway.read(f.request, () => {
    originalCalls++
    return f.clock().getTime()
  })
  expect(receipt.response.result.kind).toBe('activity')
  expect(originalCalls).toBeGreaterThan(0)
  f.setTime(until)
  expect(() => receipt.assertCurrent()).toThrow(LearningIdentityUnavailableError)
  f.setTime(f.at + 60)
  expect(() => receipt.assertCurrent()).toThrow(LearningIdentityUnavailableError)
})

test('eco de outro sujeito/operação nunca é aceito como página desta consulta', async () => {
  const f = fixture(),
    gateway = createHubSubjectReportHttpGateway({
      baseUrl: 'http://hub.test',
      hmacSecret: 'test-only',
      clock: f.clock,
      fetchImpl: async () =>
        Response.json({
          request: { ...f.request, operationId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' },
          checkedAt: f.clock().toISOString(),
          validUntil: f.request.window.validUntil,
          result: f.result,
        }),
    })
  expect(
    await gateway
      .read(f.request, () => f.clock().getTime())
      .then(
        () => null,
        (error: unknown) => error,
      ),
  ).toBeInstanceOf(LearningIdentityUnavailableError)
})

test('redirect307 real não encaminha HMAC nem corpo privado para o segundo destino', async () => {
  const f = fixture()
  let forwarded = 0
  const target = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch() {
      forwarded++
      return Response.json({})
    },
  })
  const origin = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch() {
      return Response.redirect(new URL('/capture', target.url), 307)
    },
  })
  try {
    const gateway = createHubSubjectReportHttpGateway({
      baseUrl: origin.url.toString(),
      hmacSecret: 'private-test-only',
      clock: f.clock,
    })
    expect(
      await gateway
        .read(f.request, () => f.clock().getTime())
        .then(
          () => null,
          (error: unknown) => error,
        ),
    ).toBeInstanceOf(LearningIdentityUnavailableError)
    expect(forwarded).toBe(0)
  } finally {
    origin.stop(true)
    target.stop(true)
  }
})

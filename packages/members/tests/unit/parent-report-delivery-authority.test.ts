/** Synthetic private source frames/transport; not evidence of real Auth or PostgreSQL. */
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalParentReportAuthorization,
  type ParentReportAuthorization,
  type ParentReportAuthorizationRequest,
} from '@sistemazero/core/parent-report-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import { CurrentParentReportDelivery } from '../../src/domain/guardians/parent-report-delivery-context'
import { createParentReportDeliveryHttpGateway } from '../../src/infrastructure/gateways/parent-report-delivery-http.gateway'

const at = Date.parse('2026-12-03T10:00:00Z')
function fixture() {
  let now = at
  const guardianId = randomUUID(),
    profileId = randomUUID()
  const request: ParentReportAuthorizationRequest = {
    purpose: 'weekly_parent_report_v1',
    operationId: randomUUID(),
    guardianId,
    profileIds: [profileId],
    window: {
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 2000).toISOString(),
    },
  }
  const result: ParentReportAuthorization['result'] = {
    state: 'authorized',
    recipient: {
      accountId: guardianId,
      email: 'private-parent@example.invalid',
      name: 'Responsável',
      generationCreatedAt: '2020-01-01T00:00:00.123456Z',
    },
    children: [
      {
        identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: randomUUID() },
        generationCreatedAt: '2025-01-01T00:00:00.123457Z',
        name: 'Criança',
        authorizationVersion: 1,
        basis: 'guardian',
      },
    ],
  }
  const frame: ParentReportAuthorization = {
    source: 'auth-weekly-parent-report-v1',
    request: structuredClone(request),
    result,
    validUntil: request.window.validUntil,
    snapshotHash: sha256Hex(canonicalParentReportAuthorization({ request, result })),
  }
  const clock = () => new Date(now)
  return {
    request,
    frame,
    clock,
    setTime(value: number) {
      now = value
    },
    capture: (candidate: ParentReportAuthorization = frame) =>
      CurrentParentReportDelivery.capture({ request, frame: candidate, started: at, clock }),
  }
}
test('job scope is private and immutable; expiry/regression latches and cannot renew authority', () => {
  const f = fixture(),
    scope = f.capture(),
    initial = scope.children
  expect(JSON.stringify(scope)).toBe('{}')
  if (f.frame.result.state !== 'authorized') throw new Error('Fixture shape')
  f.frame.result.recipient.email = 'other@example.invalid'
  f.frame.result.children[0]!.name = 'Alterado'
  expect(scope.recipient.email).toBe('private-parent@example.invalid')
  expect(scope.children).toEqual(initial)
  f.setTime(at + 2000)
  expect(() => scope.children).toThrow()
  f.setTime(at)
  expect(() => scope.children).toThrow()
  const g = fixture(),
    second = g.capture()
  g.setTime(at + 500)
  second.assertCurrent()
  g.setTime(at + 499)
  expect(() => second.recipient).toThrow()
  g.setTime(at + 501)
  expect(() => second.recipient).toThrow()
})
test('tampered request/hash or denied authority cannot become a job context', () => {
  const f = fixture()
  expect(() => f.capture({ ...f.frame, snapshotHash: 'f'.repeat(64) })).toThrow()
  const g = fixture()
  const changed = { ...g.frame, request: { ...g.frame.request, operationId: randomUUID() } }
  expect(() =>
    g.capture({ ...changed, snapshotHash: sha256Hex(canonicalParentReportAuthorization(changed)) }),
  ).toThrow()
  const h = fixture()
  const denied: ParentReportAuthorization = { ...h.frame, result: { state: 'denied' } }
  expect(() =>
    h.capture({ ...denied, snapshotHash: sha256Hex(canonicalParentReportAuthorization(denied)) }),
  ).toThrow()
})
test('source transport is private, refuses redirect and correlates the exact original request', async () => {
  const f = fixture(),
    requests: Array<{ url: string; headers: Headers; redirect: RequestRedirect | undefined }> = []
  let replyFrame = f.frame
  const source = createParentReportDeliveryHttpGateway({
    baseUrl: 'http://auth.test',
    internalToken: 'fixture-internal-token',
    clock: f.clock,
    fetchImpl: async (input, options) => {
      requests.push({
        url: String(input),
        headers: new Headers(options?.headers),
        redirect: options?.redirect,
      })
      expect(JSON.parse(String(options?.body))).toEqual(f.request)
      return Response.json(replyFrame)
    },
  })
  const frame = await source.authorize(f.request)
  expect(frame).toEqual(f.frame)
  expect(requests[0]?.url).toBe('http://auth.test/auth/internal/parent-report-authorization')
  expect(requests[0]?.headers.get('x-consumer-id')).toBe('members')
  expect(requests[0]?.headers.get('authorization')).toBeNull()
  expect(requests[0]?.redirect).toBe('error')
  replyFrame = { ...f.frame, request: { ...f.frame.request, guardianId: randomUUID() } }
  const error = await source.authorize(f.request).then(
    () => null,
    (cause: unknown) => cause,
  )
  expect(error).toMatchObject({ code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE' })
  expect(JSON.stringify(error)).not.toContain('private-parent')
})
test('candidate pages cannot repeat a preceding tuple; expired source never becomes an empty page', async () => {
  const f = fixture(),
    after = { guardianId: f.request.guardianId, profileId: f.request.profileIds[0]! }
  const source = createParentReportDeliveryHttpGateway({
    baseUrl: 'http://auth.test',
    internalToken: 'fixture-internal-token',
    clock: f.clock,
    fetchImpl: async () => Response.json({ candidates: [after], nextCursor: null }),
  })
  expect(
    await source
      .candidates({ purpose: 'weekly_parent_report_candidates_v1', after, limit: 1 })
      .then(
        () => null,
        (cause: unknown) => cause,
      ),
  ).toMatchObject({ code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE' })
  const late = createParentReportDeliveryHttpGateway({
    baseUrl: 'http://auth.test',
    internalToken: 'fixture-internal-token',
    clock: f.clock,
    fetchImpl: async () => {
      f.setTime(at + 2000)
      return Response.json(f.frame)
    },
  })
  expect(
    await late.authorize(f.request).then(
      () => null,
      (cause: unknown) => cause,
    ),
  ).toMatchObject({ code: 'PARENT_REPORT_DELIVERY_UNAVAILABLE' })
})

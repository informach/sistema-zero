import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ParentReportAuthorizationRequestSchema,
  ParentReportAuthorizationSchema,
  ParentReportCandidatePageSchema,
} from '../src/parent-report-delivery'

function frame() {
  const guardianId = randomUUID(),
    profileId = randomUUID()
  return {
    source: 'auth-weekly-parent-report-v1',
    request: {
      purpose: 'weekly_parent_report_v1',
      operationId: randomUUID(),
      guardianId,
      profileIds: [profileId],
      window: { checkedAt: '2026-12-03T10:00:00.000Z', validUntil: '2026-12-03T10:00:02.000Z' },
    },
    result: {
      state: 'authorized',
      recipient: {
        accountId: guardianId,
        email: 'parent@example.invalid',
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
    },
    validUntil: '2026-12-03T10:00:02.000Z',
    snapshotHash: 'a'.repeat(64),
  }
}
test('job cannot supply a session, payer, recipient email or a general-purpose authority', () => {
  const value = frame()
  expect(ParentReportAuthorizationSchema.safeParse(value).success).toBe(true)
  for (const extra of [
    { sessionId: randomUUID() },
    { payerId: randomUUID() },
    { email: 'other@example.invalid' },
    { role: 'admin' },
  ])
    expect(
      ParentReportAuthorizationRequestSchema.safeParse({ ...value.request, ...extra }).success,
    ).toBe(false)
  expect(
    ParentReportAuthorizationRequestSchema.safeParse({ ...value.request, purpose: 'read_progress' })
      .success,
  ).toBe(false)
  expect(
    ParentReportAuthorizationRequestSchema.safeParse({
      ...value.request,
      profileIds: [value.request.profileIds[0], value.request.profileIds[0]],
    }).success,
  ).toBe(false)
})
test('delivery is all-or-nothing for the exact guardian, child namespace and original window', () => {
  const value = frame()
  for (const wrong of [
    {
      ...value,
      result: {
        ...value.result,
        recipient: { ...value.result.recipient, accountId: randomUUID() },
      },
    },
    { ...value, result: { ...value.result, children: [] } },
    {
      ...value,
      result: { ...value.result, children: [value.result.children[0], value.result.children[0]] },
    },
    { ...value, validUntil: '2026-12-03T10:00:02.001Z' },
    {
      ...value,
      result: {
        ...value.result,
        children: [
          {
            ...value.result.children[0],
            identity: { kind: 'adult_account', accountId: value.request.profileIds[0] },
          },
        ],
      },
    },
  ])
    expect(ParentReportAuthorizationSchema.safeParse(wrong).success).toBe(false)
})
test('candidate cursors cannot silently truncate or repeat a child', () => {
  const guardianId = randomUUID(),
    profileId = randomUUID(),
    key = { guardianId, profileId }
  expect(
    ParentReportCandidatePageSchema.safeParse({ candidates: [key], nextCursor: key }).success,
  ).toBe(true)
  expect(
    ParentReportCandidatePageSchema.safeParse({ candidates: [key, key], nextCursor: key }).success,
  ).toBe(false)
  expect(
    ParentReportCandidatePageSchema.safeParse({
      candidates: [key],
      nextCursor: { guardianId, profileId: randomUUID() },
    }).success,
  ).toBe(false)
  expect(
    ParentReportCandidatePageSchema.safeParse({ candidates: [], nextCursor: key }).success,
  ).toBe(false)
})

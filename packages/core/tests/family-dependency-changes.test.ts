import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FamilyDependencyChangesClaimRequestSchema,
  FamilyDependencyChangesClaimResponseSchema,
  FamilyDependencyChangesAckRequestSchema,
  FamilyDependencyChangesAckResponseSchema,
} from '../src/family-continuity'

function fixture() {
  const checkedAt = '2026-12-11T12:00:00.000Z',
    validUntil = '2026-12-11T12:00:02.000Z'
  const request = FamilyDependencyChangesClaimRequestSchema.parse({
    purpose: 'family_dependency_changes_claim_v1',
    limit: 1,
    window: { checkedAt, validUntil },
  })
  const record = {
    profileId: randomUUID(),
    profileAgeVersion: 3,
    claimId: randomUUID(),
    leaseUntil: '2026-12-11T12:05:00.000Z',
  }
  const frame = {
    source: 'auth-family-dependency-changes-claim-v1',
    request,
    records: [record],
    checkedAt,
    validUntil,
  }
  return { request, record, frame }
}
test('hint protocol is bounded, source-specific and carries only scheduling fields', () => {
  const f = fixture()
  expect(FamilyDependencyChangesClaimResponseSchema.parse(f.frame).records).toEqual([f.record])
  expect(
    FamilyDependencyChangesClaimResponseSchema.safeParse({ ...f.frame, records: [] }).success,
  ).toBe(true)
  expect(
    FamilyDependencyChangesClaimResponseSchema.safeParse({
      ...f.frame,
      records: [{ ...f.record, birthDate: '2001-01-01' }],
    }).success,
  ).toBe(false)
  expect(
    FamilyDependencyChangesClaimResponseSchema.safeParse({
      ...f.frame,
      records: [f.record, f.record],
    }).success,
  ).toBe(false)
  expect(
    FamilyDependencyChangesClaimResponseSchema.safeParse({
      ...f.frame,
      validUntil: '2026-12-11T12:00:03.000Z',
    }).success,
  ).toBe(false)
  expect(
    FamilyDependencyChangesClaimResponseSchema.safeParse({
      ...f.frame,
      records: [{ ...f.record, leaseUntil: '2026-12-11T13:00:00.000Z' }],
    }).success,
  ).toBe(false)
  expect(
    FamilyDependencyChangesClaimRequestSchema.safeParse({ ...f.request, limit: 101 }).success,
  ).toBe(false)
})
test('ACK binds the exact profile revision and claim and cannot acknowledge more than requested', () => {
  const f = fixture()
  const { leaseUntil: _leaseUntil, ...record } = f.record
  const request = FamilyDependencyChangesAckRequestSchema.parse({
    purpose: 'family_dependency_changes_ack_v1',
    records: [record],
    window: f.request.window,
  })
  const frame = {
    source: 'auth-family-dependency-changes-ack-v1',
    request,
    acknowledged: 1,
    ...f.request.window,
  }
  expect(FamilyDependencyChangesAckResponseSchema.safeParse(frame).success).toBe(true)
  expect(
    FamilyDependencyChangesAckResponseSchema.safeParse({ ...frame, acknowledged: 2 }).success,
  ).toBe(false)
  expect(
    FamilyDependencyChangesAckRequestSchema.safeParse({ ...request, records: [record, record] })
      .success,
  ).toBe(false)
  expect(
    FamilyDependencyChangesAckRequestSchema.safeParse({
      ...request,
      records: [{ ...record, profileAgeVersion: 0 }],
    }).success,
  ).toBe(false)
})

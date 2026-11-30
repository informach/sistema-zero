import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  assertHostingSourceSnapshot,
  HostingSourceConflictError,
  hostingSourceSnapshotHash,
  prepareHostingSourceSnapshot,
} from '../../src/domain/studio/hosting-source-state'
import { hostingSourceProposal } from '../fakes/hosting-source'

const at = '2026-11-30T12:00:00.000Z'
const apply = (
  proposal: unknown,
  prior: Parameters<typeof prepareHostingSourceSnapshot>[1] = null,
  now = at,
) => prepareHostingSourceSnapshot(proposal, prior, randomUUID(), now)
function nextPayment(proposal: ReturnType<typeof hostingSourceProposal>, version: number) {
  const next = structuredClone(proposal),
    entry = next.dependencies.find((entry) => entry.kind === 'payments')
  if (!entry) throw new Error('Controlled financial dependency missing')
  entry.version = version
  entry.hash = String(version).padStart(64, '0')
  return next
}

test('source revisions are owned locally; a newer confirmed empty snapshot retains the same real source', () => {
  const proposal = hostingSourceProposal(),
    first = apply(proposal).snapshot
  const next = nextPayment(proposal, 2)
  next.resolution = { status: 'resolved', effectiveAt: at, intervals: [] }
  const second = apply(next, first).snapshot
  expect(first.sourceVersion).toBe(1)
  expect(second.sourceVersion).toBe(2)
  expect(second.definition).toEqual(first.definition)
  expect(second.resolution).toEqual({ status: 'resolved', effectiveAt: at, intervals: [] })
  expect(second.dependencies.find((entry) => entry.kind === 'payments')?.version).toBe(2)
  expect(second.eventId).not.toBe(first.eventId)
  expect(assertHostingSourceSnapshot(second)).toEqual(second)
})

test('review has no invented cutoff and retains high-water marks, so an older paid version cannot restore access', () => {
  const proposal = nextPayment(hostingSourceProposal(), 7),
    first = apply(proposal).snapshot
  const review = structuredClone(proposal)
  review.dependencies = review.dependencies.map((entry) =>
    entry.kind === 'payments' ? { ...entry, version: null, hash: 'e'.repeat(64) } : entry,
  )
  review.resolution = { status: 'review', reason: 'financial-proof-unavailable' }
  const pending = apply(review, first).snapshot
  expect(pending.sourceVersion).toBe(2)
  expect(pending.resolution).toEqual({ status: 'review', reason: 'financial-proof-unavailable' })
  expect(pending.watermarks.find((entry) => entry.kind === 'payments')?.version).toBe(7)
  expect(() => apply(nextPayment(proposal, 6), pending)).toThrow(HostingSourceConflictError)
  const recovered = apply(proposal, pending).snapshot
  expect(recovered.sourceVersion).toBe(3)
  expect(recovered.dependencies.find((entry) => entry.kind === 'payments')?.version).toBe(7)
})

test('unchanged evidence is idempotent despite event ID, clock, dependency ordering and duplicate windows', () => {
  const proposal = hostingSourceProposal(),
    original = canonicalJson(proposal),
    first = apply(proposal).snapshot
  const shuffled = structuredClone(proposal)
  shuffled.dependencies.reverse()
  shuffled.definition.dependencyKeys.reverse()
  if (shuffled.resolution.status === 'resolved')
    shuffled.resolution.intervals.push(...shuffled.resolution.intervals)
  const replay = apply(shuffled, first, '2026-12-01T12:00:00.000Z')
  expect(replay.outcome).toBe('unchanged')
  expect(replay.snapshot.eventId).toBe(first.eventId)
  expect(replay.snapshot.recordedAt).toBe(first.recordedAt)
  expect(canonicalJson(proposal)).toBe(original)
  expect(hostingSourceSnapshotHash(replay.snapshot)).toBe(hostingSourceSnapshotHash(first))
})

test('same authority version with different evidence, or changed output with unchanged dependencies, is a conflict', () => {
  const proposal = hostingSourceProposal(),
    first = apply(proposal).snapshot
  const altered = structuredClone(proposal)
  altered.dependencies[0]!.hash = 'c'.repeat(64)
  expect(() => apply(altered, first)).toThrow(HostingSourceConflictError)
  const changedOutput = structuredClone(proposal)
  changedOutput.resolution = { status: 'resolved', effectiveAt: at, intervals: [] }
  expect(() => apply(changedOutput, first)).toThrow(HostingSourceConflictError)
})

test('owner, original definition and declared dependencies cannot be replaced or dropped', () => {
  const proposal = hostingSourceProposal(),
    first = apply(proposal).snapshot
  const otherOwner = structuredClone(proposal)
  otherOwner.definition.accountId = randomUUID()
  expect(() => apply(otherOwner, first)).toThrow(HostingSourceConflictError)
  const otherSnapshot = structuredClone(proposal)
  if (otherSnapshot.definition.authority.kind === 'entitlement')
    otherSnapshot.definition.authority.snapshotHash = 'f'.repeat(64)
  expect(() => apply(otherSnapshot, first)).toThrow(HostingSourceConflictError)
  const dropped = structuredClone(proposal)
  dropped.dependencies = dropped.dependencies.filter((entry) => entry.kind !== 'admin')
  expect(() => apply(dropped, first)).toThrow(HostingSourceConflictError)
  dropped.definition.dependencyKeys = dropped.definition.dependencyKeys.filter(
    (entry) => entry.kind !== 'admin',
  )
  expect(() => apply(dropped, first)).toThrow(HostingSourceConflictError)
})

test('unknown facts can start a review source but cannot be accepted as resolved or forget a known version', () => {
  const proposal = hostingSourceProposal()
  proposal.dependencies = proposal.dependencies.map((entry) =>
    entry.kind === 'payments' ? { ...entry, version: null } : entry,
  )
  expect(() => apply(proposal)).toThrow(HostingSourceConflictError)
  proposal.resolution = { status: 'review', reason: 'financial-facts-unresolved' }
  const first = apply(proposal).snapshot
  expect(first.watermarks.find((entry) => entry.kind === 'payments')).toMatchObject({
    version: null,
    hash: null,
  })
  const known = nextPayment(proposal, 3)
  known.resolution = hostingSourceProposal().resolution
  expect(apply(known, first).snapshot.sourceVersion).toBe(2)
})

test('invalid windows, false-only intervals, malformed prior records and unsafe clocks cannot be persisted', () => {
  const proposal = hostingSourceProposal(),
    first = apply(proposal).snapshot
  if (proposal.resolution.status !== 'resolved')
    throw new Error('Expected controlled resolved state')
  proposal.resolution.intervals[0]!.endsAt = proposal.resolution.intervals[0]!.startsAt
  expect(() => apply(proposal)).toThrow(HostingSourceConflictError)
  proposal.resolution.intervals[0]!.endsAt = null
  proposal.resolution.intervals[0]!.benefits = { singlePlayer: false, multiplayer: false }
  expect(() => apply(proposal)).toThrow(HostingSourceConflictError)
  expect(() => assertHostingSourceSnapshot({ ...first, contentHash: 'c'.repeat(64) })).toThrow(
    HostingSourceConflictError,
  )
  const next = nextPayment(
    {
      definition: first.definition,
      dependencies: first.dependencies,
      resolution: first.resolution,
    },
    2,
  )
  expect(() => apply(next, first, '2026-11-29T00:00:00Z')).toThrow(HostingSourceConflictError)
})

test('review cannot contain an invented cutoff or partial grant and exhausted or future formats fail closed', () => {
  const proposal = hostingSourceProposal(),
    first = apply(proposal).snapshot
  for (const resolution of [
    { status: 'review', reason: 'financial-facts-unresolved', effectiveAt: at },
    { status: 'review', reason: 'financial-facts-unresolved', intervals: [] },
    { status: 'future-state' },
  ])
    expect(() => apply({ ...proposal, resolution })).toThrow(HostingSourceConflictError)
  expect(() => assertHostingSourceSnapshot({ ...first, version: 2 })).toThrow(
    HostingSourceConflictError,
  )
  expect(() =>
    apply(nextPayment(proposal, 2), { ...first, sourceVersion: Number.MAX_SAFE_INTEGER }),
  ).toThrow(HostingSourceConflictError)
  const zero = structuredClone(proposal)
  zero.dependencies.forEach((entry) => {
    if (entry.kind === 'normalizer') entry.version = 0
  })
  expect(() => apply(zero)).toThrow(HostingSourceConflictError)
})

test('declared institutional authority stays bound to its actual allocation and individual beneficiary', () => {
  const profileId = randomUUID(),
    allocationId = randomUUID()
  const proposal = hostingSourceProposal()
  proposal.definition.source = { kind: 'institution-license', id: allocationId }
  proposal.definition.authority = {
    kind: 'institution-license',
    profileId,
    allocationId,
    institutionId: randomUUID(),
    licenseId: randomUUID(),
  }
  proposal.definition.beneficiary = { kind: 'profile', profileId }
  proposal.definition.dependencyKeys = [
    { kind: 'normalizer', id: 'hosting' },
    { kind: 'institution', id: allocationId },
    { kind: 'benefits', id: allocationId },
  ]
  proposal.dependencies = proposal.definition.dependencyKeys.map((entry) => ({
    ...entry,
    version: 1,
    hash: 'b'.repeat(64),
  }))
  expect(apply(proposal).snapshot.definition.beneficiary).toEqual({ kind: 'profile', profileId })
  proposal.definition.beneficiary = { kind: 'account' }
  expect(() => apply(proposal)).toThrow(HostingSourceConflictError)
})

test('a profile-owned entitlement cannot become account-wide permission or be assigned to another profile', () => {
  const proposal = hostingSourceProposal(),
    profileId = randomUUID()
  if (proposal.definition.authority.kind !== 'entitlement')
    throw new Error('Expected entitlement fixture')
  proposal.definition.authority.ownerId = profileId
  expect(() => apply(proposal)).toThrow(HostingSourceConflictError)
  proposal.definition.beneficiary = { kind: 'profile', profileId: randomUUID() }
  expect(() => apply(proposal)).toThrow(HostingSourceConflictError)
  proposal.definition.beneficiary = { kind: 'profile', profileId }
  expect(apply(proposal).snapshot.definition.beneficiary).toEqual({ kind: 'profile', profileId })
})

test('known zero administrative actions can retain an empty source but never create positive manual permission', () => {
  const proposal = hostingSourceProposal(),
    authority = proposal.definition.authority
  if (authority.kind !== 'entitlement') throw new Error('Expected controlled entitlement')
  proposal.definition.source = {
    kind: 'manual',
    id: `entitlement-admin:${authority.entitlementId}`,
  }
  proposal.definition.dependencyKeys = proposal.definition.dependencyKeys.filter(
    (entry) => entry.kind !== 'payments',
  )
  proposal.dependencies = proposal.dependencies.filter((entry) => entry.kind !== 'payments')
  expect(() => apply(proposal)).toThrow(HostingSourceConflictError)
  proposal.resolution = { status: 'resolved', effectiveAt: at, intervals: [] }
  const empty = apply(proposal).snapshot
  expect(empty.resolution).toMatchObject({ status: 'resolved', intervals: [] })
  proposal.dependencies = proposal.dependencies.map((entry) =>
    entry.kind === 'admin' ? { ...entry, version: 1, hash: 'e'.repeat(64) } : entry,
  )
  proposal.resolution = hostingSourceProposal().resolution
  expect(apply(proposal, empty).snapshot.sourceVersion).toBe(2)
})

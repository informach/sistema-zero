import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { GrantEvidenceSchema } from '../../src/domain/access-rights/access-facts'
import { OriginalWorkStart, RecordWorkStartSchema } from '../../src/domain/access-rights/work-start'

/** Synthetic commercial facts; this tests the private proof, not an Auth admission. */
function fixture() {
  const at = new Date('2026-12-04T12:00:00.000Z'),
    profileId = randomUUID(),
    familyId = randomUUID()
  const source = { kind: 'purchase' as const, id: randomUUID(), version: 2 },
    grantId = randomUUID()
  const resource = {
    kind: 'activity_library' as const,
    libraryId: randomUUID(),
    catalogAudience: 'family' as const,
  }
  const evidence = GrantEvidenceSchema.parse({
    familyDependency: null,
    grant: {
      id: grantId,
      source,
      beneficiary: { kind: 'family', familyId },
      resource,
      actions: ['start', 'edit', 'read', 'export'],
      startsAt: '2026-12-01T00:00:00.000Z',
      endsAt: '2027-01-01T00:00:00.000Z',
      status: 'active',
      policyVersion: 'fixture',
    },
    source: { ...source, state: 'confirmed' },
    allocation: {
      grantId,
      profileId,
      owner: { kind: 'family', familyId },
      version: 3,
      state: 'active',
      startsAt: '2026-12-01T00:00:00.000Z',
      endsAt: null,
    },
  })
  const command = RecordWorkStartSchema.parse({
    profileId,
    licensedResource: resource,
    work: { kind: 'activity_attempt', attemptId: randomUUID() },
  })
  return { at, command, evidence, grantId }
}

describe('original work start proof', () => {
  test('financial evidence requires the actual original clock, which survives SQL revalidation', () => {
    const f = fixture()
    let now = f.at.getTime()
    const window = createAuthorityWindow({
      clock: () => new Date(now),
      unavailable: () => new Error('expired operation'),
    })
    const evidence = GrantEvidenceSchema.parse({
      ...f.evidence,
      familyDependency: {
        state: 'known',
        profileId: f.command.profileId,
        familyId:
          f.evidence.grant.beneficiary.kind === 'family'
            ? f.evidence.grant.beneficiary.familyId
            : randomUUID(),
        profileAgeVersion: 1,
        dependentUntil: new Date(now + 1000).toISOString(),
        window: window.snapshot(),
      },
    })
    expect(() => OriginalWorkStart.prepare(f.command, [evidence], f.at)).toThrow(
      'janela financeira original',
    )
    const proof = OriginalWorkStart.prepare(f.command, [evidence], f.at, [f.grantId], window)
    const license = proof.dependency?.license(f.command.profileId)
    expect(license?.state).toBe('known')
    // The native SQL projection may report the narrower same physical operation window.
    expect(() =>
      proof.revalidate([{ ...evidence, familyDependency: license ?? null }]),
    ).not.toThrow()
    now += 1000
    expect(() => proof.rows).toThrow('expired operation')
    expect(() => proof.revalidate([evidence])).toThrow('expired operation')
  })

  test('preserves original start and facts despite mutation of inputs or row projections', () => {
    const f = fixture(),
      expected = f.at.getTime()
    const proof = OriginalWorkStart.prepare(f.command, [f.evidence], f.at, [f.grantId])
    f.at.setTime(expected + 5000)
    Reflect.set(f.evidence.source, 'version', 8)
    const rows = proof.rows
    rows[0]?.startedAt.setTime(expected + 10000)
    expect(proof.startedAt.getTime()).toBe(expected)
    expect(proof.rows[0]?.startedAt.getTime()).toBe(expected)
  })

  test('an allowed new grant cannot substitute the original admitted grant ID', () => {
    const f = fixture()
    expect(() => OriginalWorkStart.prepare(f.command, [f.evidence], f.at, [randomUUID()])).toThrow()
  })

  test('source and allocation versions must still be exactly those originally admitted', () => {
    const f = fixture(),
      proof = OriginalWorkStart.prepare(f.command, [f.evidence], f.at, [f.grantId])
    expect(() =>
      proof.revalidate([{ ...f.evidence, source: { ...f.evidence.source, version: 3 } }]),
    ).toThrow()
    const allocation = f.evidence.allocation
    if (!allocation) throw new Error('Missing family allocation')
    expect(() =>
      proof.revalidate([{ ...f.evidence, allocation: { ...allocation, version: 4 } }]),
    ).toThrow()
    expect(() => proof.revalidate([f.evidence])).not.toThrow()
  })
})

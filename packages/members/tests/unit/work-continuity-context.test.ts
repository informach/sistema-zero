import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { FamilyDependencySnapshot } from '../../src/domain/access-rights/family-dependency-snapshot'
import { resolveWorkContinuityContext } from '../../src/infrastructure/persistence/drizzle/work-continuity-context'

function fixture() {
  const now = Date.parse('2026-12-11T12:00:00Z'),
    cut = now - 86_400_000
  const profileId = randomUUID(),
    familyId = randomUUID()
  const row = {
    qualified: true,
    financial: true,
    profileId,
    familyId,
    allocationState: 'active',
    allocationAgeVersion: 7,
    minimumAgeVersion: 7,
    cachedCutMs: cut,
    allocationEndMs: null,
    grantEndMs: null,
    grantRevokedMs: null,
    segmentStartMs: cut - 86_400_000,
    startedAtMs: cut - 1000,
    coveredFromMs: cut - 86_400_000,
    coveredUntilMs: cut,
  }
  const facts = (until = cut, version = 7) => {
    const window = createAuthorityWindow({
      clock: () => new Date(now),
      unavailable: () => new Error('EXPIRED'),
    })
    return new FamilyDependencySnapshot(window, {
      ...window.snapshot(),
      records: [
        {
          state: 'known',
          profileId,
          familyId,
          profileAgeVersion: version,
          dependentUntil: new Date(until).toISOString(),
        },
      ],
    })
  }
  return { now, cut, row, facts }
}

test('a live receipt needs a current fact matching its actual coverage segment', () => {
  const f = fixture()
  expect(resolveWorkContinuityContext(f.row)).toEqual({
    qualified: true,
    dependency: { state: 'unavailable' },
  })
  expect(resolveWorkContinuityContext(f.row, f.facts()).dependency?.state).toBe('known')
  for (const corrected of [f.cut - 1000, f.cut + 1000])
    expect(resolveWorkContinuityContext(f.row, f.facts(corrected, 8))).toEqual({
      qualified: true,
      dependency: { state: 'unavailable' },
    })
  expect(
    resolveWorkContinuityContext({ ...f.row, minimumAgeVersion: 8 }, f.facts()).dependency?.state,
  ).toBe('unavailable')
})

test('terminal receipts retain history and only the matching interval remains current', () => {
  const f = fixture()
  const terminal = { ...f.row, allocationState: 'ended', allocationEndMs: f.now }
  expect(resolveWorkContinuityContext(terminal)).toEqual({ qualified: true, dependency: null })
  expect(resolveWorkContinuityContext({ ...terminal, cachedCutMs: f.cut - 1 })).toEqual({
    qualified: false,
    dependency: null,
  })
  expect(resolveWorkContinuityContext({ ...terminal, allocationAgeVersion: null })).toEqual({
    qualified: false,
    dependency: null,
  })
})

test('orphan or refused native graphs never become independent grants', () => {
  expect(resolveWorkContinuityContext(null)).toEqual({ qualified: false, dependency: null })
  const f = fixture()
  expect(resolveWorkContinuityContext({ ...f.row, qualified: false }, f.facts())).toEqual({
    qualified: false,
    dependency: null,
  })
})

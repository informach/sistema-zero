import { expect, test } from 'bun:test'
import { prepareEntitlementAdminContext } from '../../src/domain/entitlement/entitlement-admin-context'
import { scopePurchasedEntitlementCaptures } from '../../src/domain/entitlement/financial-admin-coverage'
import { normalizeFinancialCaptures } from '../../src/domain/entitlement/financial-coverage'
import { normalizeLicensedCourseCaptures } from '../../src/domain/entitlement/licensed-course-coverage'
import {
  financialCoverageDay as day,
  financialAdminCoverageFixture,
  financialCoverageTerms as terms,
} from '../fixtures/financial-admin-coverage'

function resolve(f: ReturnType<typeof financialAdminCoverageFixture>, grace = 3) {
  return scopePurchasedEntitlementCaptures(
    normalizeFinancialCaptures(f.snapshot, terms),
    normalizeLicensedCourseCaptures(f.snapshot, terms, {
      version: 1,
      subscriptionGraceDays: grace,
    }),
    { entitlement: f.row(), actions: f.actions, asOf: day(30) },
  )
}

test('one actual audit cuts licensed grace without appending grace to money or the administrative cut', () => {
  const f = financialAdminCoverageFixture()
  f.capture(1, 1, 10)
  f.act('revoke', 12)
  const result = resolve(f)
  expect(result.status).toBe('resolved')
  if (result.status !== 'resolved') throw new Error('Expected the real audit to resolve')
  expect(result.financial).toMatchObject({
    status: 'resolved',
    coverage: { windows: [{ startsAt: day(1), endsAt: day(10) }] },
  })
  expect(result.licensed).toMatchObject({
    status: 'resolved',
    coverage: { windows: [{ startsAt: day(1), endsAt: day(12) }] },
  })
  expect(result.administrative).toMatchObject({ status: 'resolved', revision: 1, windows: [] })
  expect(result.context.timeline.status).toBe('resolved')
})

test('restoration never revives old captures, while later money and manual windows remain independent', () => {
  const f = financialAdminCoverageFixture()
  f.capture(1, 1, 20)
  f.act('revoke', 3)
  f.act('extend', 6, 12)
  f.capture(7, 7, 10)
  const result = resolve(f)
  if (result.status !== 'resolved') throw new Error('Expected the real audit to resolve')
  expect(result.financial).toMatchObject({
    status: 'resolved',
    coverage: {
      windows: [
        { startsAt: day(1), endsAt: day(3) },
        { startsAt: day(7), endsAt: day(10) },
      ],
    },
  })
  expect(result.licensed).toMatchObject({
    status: 'resolved',
    coverage: {
      windows: [
        { startsAt: day(1), endsAt: day(3) },
        { startsAt: day(7), endsAt: day(13) },
      ],
    },
  })
  expect(result.administrative).toMatchObject({
    status: 'resolved',
    revision: 2,
    windows: [{ startsAt: day(6), endsAt: day(12) }],
  })
})

test('unconfirmed money closes both paid branches and preserves a real independent manual extension', () => {
  const f = financialAdminCoverageFixture()
  f.capture(1, 1, 10)
  f.snapshot.facts.captures[0]!.ledgerConfirmed = false
  f.act('extend', 5, 15)
  const result = resolve(f)
  if (result.status !== 'resolved') throw new Error('Expected independent Admin authority')
  expect(result.financial).toMatchObject({
    status: 'review',
    reason: 'financial-captures-unresolved',
  })
  expect(result.licensed).toMatchObject({ status: 'review', reason: 'course-captures-unresolved' })
  expect(result.administrative).toMatchObject({
    status: 'resolved',
    windows: [{ startsAt: day(5), endsAt: day(15) }],
  })
})

test('a stale current row, changed snapshot binding or foreign private audit cannot create shared authority', () => {
  const f = financialAdminCoverageFixture()
  f.capture()
  f.act('extend', 5, 15)
  const financial = normalizeFinancialCaptures(f.snapshot, terms),
    course = normalizeLicensedCourseCaptures(f.snapshot, terms, {
      version: 1,
      subscriptionGraceDays: 3,
    })
  for (const entitlement of [
    { ...f.row(), version: 0 },
    { ...f.row(), productId: crypto.randomUUID() },
    { ...f.row(), userId: crypto.randomUUID() },
  ])
    expect(
      scopePurchasedEntitlementCaptures(financial, course, {
        entitlement,
        actions: f.actions,
        asOf: day(30),
      }).status,
    ).toBe('review')
})

test('cached course captures from a different source or revision are refused before union', () => {
  const f = financialAdminCoverageFixture()
  f.capture()
  const financial = normalizeFinancialCaptures(f.snapshot, terms),
    course = normalizeLicensedCourseCaptures(f.snapshot, terms, {
      version: 1,
      subscriptionGraceDays: 3,
    })
  for (const different of [
    { ...course, sourceVersion: course.sourceVersion + 1 },
    { ...course, source: { ...course.source, id: crypto.randomUUID() } },
    { ...course, source: { kind: 'purchase' as const, id: course.source.id } },
  ])
    expect(
      scopePurchasedEntitlementCaptures(financial, different, {
        entitlement: f.row(),
        actions: f.actions,
        asOf: day(30),
      }),
    ).toEqual({ status: 'review', reason: 'source-binding-conflict' })
})

test('shared preparation isolates the stored row and a course without hosting benefits still resolves', () => {
  const f = financialAdminCoverageFixture()
  f.capture(1, 1, 10)
  const raw = f.row(),
    prepared = prepareEntitlementAdminContext(raw, f.actions, day(30))
  if (prepared.status !== 'resolved') throw new Error('Expected a valid original row')
  const name = prepared.row.snapshot.name
  raw.snapshot.name = 'Changed after capture'
  expect(prepared.row.snapshot.name).toBe(name)
  // No housing decision exists on the receipt; it cannot suppress a purchased course.
  const result = resolve(f)
  expect(result).toMatchObject({
    status: 'resolved',
    financial: { status: 'resolved' },
    licensed: { status: 'resolved' },
    administrative: { status: 'none' },
  })
})

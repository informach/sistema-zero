import { expect, test } from 'bun:test'
import { capturePurchasedCourseAccessPolicy } from '../../src/domain/entitlement/course-access-policy'
import {
  normalizeEntitlementFinancialCoverage,
  normalizeEntitlementLicensedCourseCoverage,
} from '../../src/domain/entitlement/financial-admin-coverage'
import {
  financialCoverageDay as day,
  financialAdminCoverageFixture as fixture,
} from '../fixtures/financial-admin-coverage'

const originalPolicy = capturePurchasedCourseAccessPolicy(3)

test('an Admin revoke cuts the licensed grace at its actual instant', () => {
  const f = fixture()
  f.capture(1, 1, 5)
  f.act('revoke', 6)
  expect(
    normalizeEntitlementLicensedCourseCoverage({ ...f.input(), originalPolicy }).licensed,
  ).toMatchObject({
    status: 'resolved',
    coverage: { windows: [{ startsAt: day(1), endsAt: day(6) }] },
  })
  expect(normalizeEntitlementFinancialCoverage(f.input())).toMatchObject({
    status: 'resolved',
    coverage: { windows: [{ startsAt: day(1), endsAt: day(5) }] },
  })
})

test('restoration does not revive old licensed time; new cash and the manual request keep their own windows', () => {
  const f = fixture()
  const old = f.capture(1, 1, 60)
  f.act('revoke', 3)
  const restoration = f.act('extend', 10, 20),
    next = f.capture(11, 11, 15),
    result = normalizeEntitlementLicensedCourseCoverage({ ...f.input(), originalPolicy })
  expect(result.licensed).toMatchObject({
    status: 'resolved',
    coverage: {
      windows: [
        { startsAt: day(1), endsAt: day(3), paymentIds: [old] },
        { startsAt: day(11), endsAt: day(18), paymentIds: [next] },
      ],
    },
  })
  expect(result.administrative).toMatchObject({
    status: 'resolved',
    windows: [{ startsAt: day(10), endsAt: day(20), actionIds: [restoration.id] }],
  })
})

test('an unavailable policy or money cannot erase a real manual extension', () => {
  for (const unavailable of ['policy', 'money']) {
    const f = fixture()
    if (unavailable === 'policy') f.capture(1, 1, 5)
    else f.snapshot.facts.unavailable = 'CAPTURE_LIMIT'
    f.act('extend', 10, 20)
    const result = normalizeEntitlementLicensedCourseCoverage({
      ...f.input(),
      originalPolicy: unavailable === 'policy' ? null : originalPolicy,
    })
    expect(result.licensed.status).toBe('review')
    expect(result.administrative).toMatchObject({
      status: 'resolved',
      windows: [{ startsAt: day(10), endsAt: day(20) }],
    })
  }
})

test('the licensed union can use promised grace while the hosting union retains the cash gap', () => {
  const f = fixture()
  f.capture(1, 1, 5)
  f.capture(7, 7, 20)
  const result = normalizeEntitlementLicensedCourseCoverage({ ...f.input(), originalPolicy })
  expect(result.licensed).toMatchObject({
    status: 'resolved',
    coverage: { windows: [{ startsAt: day(1), endsAt: day(23) }] },
  })
  expect(normalizeEntitlementFinancialCoverage(f.input())).toMatchObject({
    status: 'resolved',
    coverage: {
      windows: [
        { startsAt: day(1), endsAt: day(5) },
        { startsAt: day(7), endsAt: day(20) },
      ],
    },
  })
})

test('invalid audit or another source grants neither a licensed period nor manual access', () => {
  for (const reason of ['hash', 'source', 'future']) {
    const f = fixture()
    f.capture(1, 1, 5)
    const action = f.act('extend', 5, 20),
      input = f.input()
    if (reason === 'hash') action.payloadHash = 'b'.repeat(64)
    if (reason === 'source') input.scope.sourceId = crypto.randomUUID()
    if (reason === 'future') input.asOf = day(4)
    const result = normalizeEntitlementLicensedCourseCoverage({ ...input, originalPolicy })
    expect(result.licensed.status).toBe('review')
    expect(result.administrative.status).toBe('review')
  }
})

test('a refund during grace combined with suspension never leaves a positive tail', () => {
  const f = fixture()
  f.capture(1, 1, 5, 6)
  f.act('revoke', 4)
  expect(
    normalizeEntitlementLicensedCourseCoverage({ ...f.input(), originalPolicy }).licensed,
  ).toMatchObject({
    status: 'resolved',
    coverage: { windows: [{ startsAt: day(1), endsAt: day(4) }] },
  })
})

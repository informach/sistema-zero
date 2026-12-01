import { expect, test } from 'bun:test'
import { capturePurchasedCourseAccessPolicy } from '../../src/domain/entitlement/course-access-policy'
import { normalizeFinancialCaptures } from '../../src/domain/entitlement/financial-coverage'
import { normalizeLicensedCourseCaptures } from '../../src/domain/entitlement/licensed-course-coverage'
import {
  financialCoverageDay as day,
  financialAdminCoverageFixture as fixture,
} from '../fixtures/financial-admin-coverage'

const policy = capturePurchasedCourseAccessPolicy(3)
const dates = (values: readonly { startsAt: string; endsAt: string | null }[]) =>
  [...values]
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((item) => [item.startsAt, item.endsAt])

test('original course grace remains a license and never enlarges the money used for hosting', () => {
  const f = fixture()
  const id = f.capture(1, 1, 5),
    input = f.input(),
    original = structuredClone(input.snapshot),
    cash = normalizeFinancialCaptures(input.snapshot, input.terms),
    course = normalizeLicensedCourseCaptures(input.snapshot, input.terms, policy)
  expect(course.basis).toBe('course-policy')
  expect(course.periods).toEqual([
    { paymentId: id, paidAt: day(1), startsAt: day(1), endsAt: day(8) },
  ])
  expect(cash.captures[0]?.endsAt).toBe(day(5))
  expect(normalizeFinancialCaptures(input.snapshot, input.terms)).toEqual(cash)
  expect(input.snapshot).toEqual(original)
  expect(course).not.toHaveProperty('captures')
})

test.each([
  3, 6, 10,
])('refund at day %s cuts the original licensed deadline, not a reconstructed endpoint', (at) => {
  const f = fixture()
  f.capture(1, 1, 5, at)
  const input = f.input(),
    course = normalizeLicensedCourseCaptures(input.snapshot, input.terms, policy)
  expect(course.periods[0]?.endsAt).toBe(day(Math.min(at, 8)))
})

test('a refund before the future period does not become usable through grace', () => {
  const f = fixture()
  f.capture(1, 10, 20, 5)
  const input = f.input(),
    course = normalizeLicensedCourseCaptures(input.snapshot, input.terms, policy)
  expect(course.periods).toHaveLength(0)
  expect(course.review).toHaveLength(0)
})

test('future licensed periods do not start early', () => {
  const f = fixture()
  f.capture(1, 40, 50)
  const input = f.input(),
    course = normalizeLicensedCourseCaptures(input.snapshot, input.terms, policy)
  expect(course.periods).toMatchObject([{ startsAt: day(40), endsAt: day(53) }])
})

test('missing or future policy cannot silently become the present server grace', () => {
  const f = fixture()
  f.capture(1, 1, 5)
  for (const unknown of [null, undefined, { version: 2, subscriptionGraceDays: 3 }]) {
    const input = f.input(),
      course = normalizeLicensedCourseCaptures(input.snapshot, input.terms, unknown)
    expect(course.periods).toHaveLength(0)
    expect(course.review.map((item) => item.reason)).toContain('COURSE_POLICY_UNAVAILABLE')
  }
})

test('confirmed zero remains zero, while monetary uncertainty remains review', () => {
  const f = fixture(),
    input = f.input()
  expect(normalizeLicensedCourseCaptures(input.snapshot, input.terms, null).review).toHaveLength(0)
  f.snapshot.facts.unavailable = 'SOURCE_BYTES_LIMIT'
  const uncertain = normalizeLicensedCourseCaptures(input.snapshot, input.terms, policy)
  expect(uncertain.periods).toHaveLength(0)
  expect(uncertain.review.map((item) => item.reason)).toContain('SOURCE_UNAVAILABLE')
})

test('a course grace can overlap two licensed cycles while their actual money gap stays separate', () => {
  const f = fixture()
  f.capture(1, 1, 5)
  f.capture(7, 7, 20)
  const input = f.input(),
    course = normalizeLicensedCourseCaptures(input.snapshot, input.terms, policy),
    cash = normalizeFinancialCaptures(input.snapshot, input.terms)
  expect(dates(course.periods)).toEqual([
    [day(1), day(8)],
    [day(7), day(23)],
  ])
  expect(dates(cash.captures)).toEqual([
    [day(1), day(5)],
    [day(7), day(20)],
  ])
})

test('one-time fixed access cannot borrow a subscription grace', () => {
  const f = fixture()
  f.capture(1, 1, 5)
  f.snapshot.facts.source.kind = 'payment'
  f.snapshot.facts.source.id = f.snapshot.facts.captures[0]!.paymentId
  f.snapshot.facts.status = 'PAID'
  f.snapshot.facts.billingIntervalMonths = null
  f.snapshot.facts.captures[0]!.billingPeriod = null
  const terms = {
      accessPolicy: { mode: 'fixed', durationValue: 6, durationUnit: 'days' },
      oneTimeStartsAt: day(1),
    },
    course = normalizeLicensedCourseCaptures(
      f.snapshot,
      terms,
      capturePurchasedCourseAccessPolicy(90),
    )
  expect(course.periods).toMatchObject([{ startsAt: day(1), endsAt: day(7) }])
})

test('an out-of-range grace or an unconfirmed capture does not yield a licensed period', () => {
  const f = fixture()
  f.capture(1, 1, 5)
  const input = f.input(),
    huge = normalizeLicensedCourseCaptures(
      input.snapshot,
      input.terms,
      capturePurchasedCourseAccessPolicy(Number.MAX_SAFE_INTEGER),
    )
  expect(huge.periods).toHaveLength(0)
  expect(huge.review.map((item) => item.reason)).toContain('COURSE_END_OUT_OF_RANGE')
  f.snapshot.facts.captures[0]!.ledgerConfirmed = false
  const unconfirmed = normalizeLicensedCourseCaptures(input.snapshot, input.terms, policy)
  expect(unconfirmed.periods).toHaveLength(0)
  expect(unconfirmed.review.map((item) => item.reason)).toContain('LEDGER_UNCONFIRMED')
})

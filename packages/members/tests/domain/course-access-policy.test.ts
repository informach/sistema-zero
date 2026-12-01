import { expect, test } from 'bun:test'
import {
  captureEntitlementCoursePolicyDependency,
  capturePurchasedCourseAccessPolicy,
  readPurchasedCourseAccessPolicy,
} from '../../src/domain/entitlement/course-access-policy'
import { EntitlementAccessUnavailableError } from '../../src/domain/entitlement/entitlement-access-definition'

test('the explicit licensed grace includes zero, is isolated and stays immutable', () => {
  for (const days of [0, 3, 12]) {
    const policy = capturePurchasedCourseAccessPolicy(days),
      snapshot = { courseAccessPolicy: { ...policy } },
      result = readPurchasedCourseAccessPolicy(snapshot)
    snapshot.courseAccessPolicy.subscriptionGraceDays = 99
    expect(result).toEqual({
      status: 'resolved',
      policy: { version: 1, subscriptionGraceDays: days },
    })
    expect(Reflect.set(policy, 'subscriptionGraceDays', 99)).toBe(false)
  }
})

test('a missing, null, future or malformed receipt cannot borrow the current server configuration', () => {
  for (const snapshot of [
    null,
    {},
    { expiresAt: '2027-01-01T00:00:00.000Z' },
    { courseAccessPolicy: null },
    { courseAccessPolicy: { version: 2, subscriptionGraceDays: 3 } },
    { courseAccessPolicy: { version: 1, subscriptionGraceDays: '3' } },
    { courseAccessPolicy: { version: 1, subscriptionGraceDays: -1 } },
    { courseAccessPolicy: { version: 1, subscriptionGraceDays: 3, multiplayer: true } },
  ])
    expect(readPurchasedCourseAccessPolicy(snapshot)).toEqual({
      status: 'review',
      reason: 'course-access-policy-unavailable',
    })
})

test('invalid configured days are unavailable rather than a positive or rounded course license', () => {
  for (const days of [-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])
    expect(() => capturePurchasedCourseAccessPolicy(days)).toThrow(
      EntitlementAccessUnavailableError,
    )
})

test('the recurring policy dependency proves the original receipt and never an inferred resulting deadline', () => {
  const id = crypto.randomUUID(),
    access = { mode: 'billing_cycle', durationValue: null, durationUnit: null }
  const absent = captureEntitlementCoursePolicyDependency(id, access, {})
  expect(absent.version).toBeNull()
  expect(captureEntitlementCoursePolicyDependency(id, access, { expiresAt: '2027-06-01' })).toEqual(
    absent,
  )
  const zero = captureEntitlementCoursePolicyDependency(id, access, {
    courseAccessPolicy: { version: 1, subscriptionGraceDays: 0 },
  })
  const three = captureEntitlementCoursePolicyDependency(id, access, {
    courseAccessPolicy: { version: 1, subscriptionGraceDays: 3 },
  })
  expect(zero.version).toBe(0)
  expect(three.version).toBe(0)
  expect(zero.hash).not.toBe(absent.hash)
  expect(three.hash).not.toBe(zero.hash)
})

test('fixed and lifetime original policies need no subscription grace and cannot borrow it', () => {
  const id = crypto.randomUUID()
  for (const access of [
    { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
    { mode: 'lifetime', durationValue: null, durationUnit: null },
  ]) {
    const plain = captureEntitlementCoursePolicyDependency(id, access, {})
    expect(plain.version).toBe(0)
    expect(
      captureEntitlementCoursePolicyDependency(id, access, {
        courseAccessPolicy: { version: 1, subscriptionGraceDays: 300 },
      }),
    ).toEqual(plain)
  }
})

test('a course policy proof refuses invalid owners or commercial policy before fingerprinting', () => {
  for (const [id, access] of [
    ['bad', { mode: 'lifetime', durationValue: null, durationUnit: null }],
    [crypto.randomUUID(), { mode: 'fixed', durationValue: -1, durationUnit: 'months' }],
  ] as const)
    expect(() => captureEntitlementCoursePolicyDependency(id, access, {})).toThrow(
      EntitlementAccessUnavailableError,
    )
})

import { expect, test } from 'bun:test'
import {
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

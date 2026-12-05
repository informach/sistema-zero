import { expect, test } from 'bun:test'
import {
  RecurringAmountLookupUnavailableError,
  RecurringAmountLookupWindow,
} from '../../src/domain/subscription/recurring-amount-lookup'

test('read-only lookup keeps its original two seconds across awaits and never reopens', () => {
  let now = Date.now()
  const frame = RecurringAmountLookupWindow.capture(() => now),
    deadline = frame.validUntil
  now += 1500
  expect(frame.remainingMs()).toBeLessThanOrEqual(500)
  expect(frame.validUntil).toBe(deadline)
  now += 500
  expect(() => frame.assertCurrent()).toThrow(RecurringAmountLookupUnavailableError)
  now -= 2000
  expect(() => frame.assertCurrent()).toThrow(RecurringAmountLookupUnavailableError)
})
test('clock rollback before expiry is terminal as well', () => {
  let now = Date.now()
  const frame = RecurringAmountLookupWindow.capture(() => now)
  now -= 1
  expect(() => frame.assertCurrent()).toThrow(RecurringAmountLookupUnavailableError)
  now += 1
  expect(() => frame.assertCurrent()).toThrow(RecurringAmountLookupUnavailableError)
})

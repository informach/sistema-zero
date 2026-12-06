import { expect, test } from 'bun:test'
import {
  type RecurringAmountLookupView,
  RecurringAmountLookupViewSchema,
} from '../src/commerce/family-order'

const subscriptionId = '00000000-0000-4000-8000-000000000066'
const checkedAt = '2026-12-05T12:00:00.000Z',
  validUntil = '2026-12-05T12:00:02.000Z'
const request = {
  subscriptionId,
  command: { key: 'original', amountCents: 29700, itemName: 'Family base' },
}
const found: RecurringAmountLookupView = {
  request,
  checkedAt,
  validUntil,
  result: {
    state: 'found',
    executionOutcome: 'UNKNOWN',
    receipt: {
      subscriptionId,
      key: 'original',
      amountCents: 29700,
      previousCents: 34690,
      currentCents: 34690,
      state: 'review',
      requestedAt: checkedAt,
      resolvedAt: checkedAt,
    },
  },
}

test('lookup preserves missing, explicit UNKNOWN and legacy null without fabricating abandonment', () => {
  expect(
    RecurringAmountLookupViewSchema.parse({
      request,
      checkedAt,
      validUntil,
      result: { state: 'missing' },
    }).result.state,
  ).toBe('missing')
  expect(RecurringAmountLookupViewSchema.parse(found).result).toEqual(found.result)
  if (found.result.state !== 'found') throw new Error('fixture')
  expect(
    RecurringAmountLookupViewSchema.parse({
      ...found,
      result: { ...found.result, executionOutcome: null },
    }).result,
  ).toEqual({ ...found.result, executionOutcome: null })
})
test('lookup correlates command and does not accept renewed windows or forged outcome/state', () => {
  if (found.result.state !== 'found') throw new Error('fixture')
  for (const value of [
    { ...found, validUntil: '2026-12-05T12:00:02.001Z' },
    { ...found, validUntil: checkedAt },
    { ...found, request: { ...request, subscriptionId: crypto.randomUUID() } },
    { ...found, request: { ...request, command: { ...request.command, key: 'other' } } },
    { ...found, request: { ...request, command: { ...request.command, amountCents: 99900 } } },
    {
      ...found,
      result: { ...found.result, receipt: { ...found.result.receipt, state: 'abandoned' } },
    },
    { ...found, result: { ...found.result, executionOutcome: 'EXECUTING' } },
    { ...found, actorId: crypto.randomUUID() },
  ])
    expect(RecurringAmountLookupViewSchema.safeParse(value).success).toBe(false)
})

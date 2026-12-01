import { expect, test } from 'bun:test'
import {
  captureEntitlementAccessDefinition,
  ENTITLEMENT_ACCESS_DEFINITION_MAX_BYTES,
  ENTITLEMENT_ACCESS_INTERVAL_LIMIT,
  EntitlementAccessUnavailableError,
} from '../../src/domain/entitlement/entitlement-access-definition'

const first = { startsAt: '2026-11-01T00:00:00.000Z', endsAt: '2026-11-05T00:00:00.000Z' },
  later = { startsAt: '2026-11-10T00:00:00.000Z', endsAt: null }

test('the definition preserves gaps and does not contain an account, commercial contract or hosting benefit', () => {
  const input = structuredClone({
      version: 1 as const,
      status: 'resolved' as const,
      intervals: [first, later],
    }),
    result = captureEntitlementAccessDefinition(input)
  expect(result.definition).toEqual(input)
  input.intervals[0] = { startsAt: first.startsAt, endsAt: later.startsAt }
  expect(result.definition.intervals).toEqual([first, later])
  expect(Reflect.set(result.definition.intervals[0]!, 'startsAt', later.startsAt)).toBe(false)
  expect(result.definition.intervals[0]?.startsAt).toBe(first.startsAt)
  expect(result.body).not.toContain('accountId')
  expect(result.body).not.toContain('singlePlayer')
})

test('equivalent timezone encodings have the same canonical definition', () => {
  const canonical = captureEntitlementAccessDefinition({
      version: 1,
      status: 'resolved',
      intervals: [first],
    }),
    equivalent = captureEntitlementAccessDefinition({
      intervals: [{ startsAt: '2026-10-31T21:00:00-03:00', endsAt: '2026-11-04T21:00:00-03:00' }],
      status: 'resolved',
      version: 1,
    })
  expect(equivalent).toEqual(canonical)
  expect(canonical.definitionHash).toBe(
    '0e75a943c19fd54f24eb91e845eb01aece70d19780f7eca560cbef03956eaf9c',
  )
})

test('known zero and uncertain coverage remain distinct definitions with no positive periods', () => {
  const zero = captureEntitlementAccessDefinition({
      version: 1,
      status: 'resolved',
      intervals: [],
    }),
    review = captureEntitlementAccessDefinition({
      version: 1,
      status: 'review',
      reason: 'financial-captures-unresolved',
      intervals: [],
    })
  expect(zero.definitionHash).not.toBe(review.definitionHash)
  expect(review.definition.intervals).toHaveLength(0)
})

test('unknown versions, authority fields, overlap, disorder and non-positive periods are refused', () => {
  for (const input of [
    { version: 2, status: 'resolved', intervals: [] },
    { version: 1, status: 'resolved', intervals: [first], accountId: crypto.randomUUID() },
    { version: 1, status: 'resolved', intervals: [later, first] },
    { version: 1, status: 'resolved', intervals: [first, first] },
    {
      version: 1,
      status: 'resolved',
      intervals: [{ startsAt: first.startsAt, endsAt: first.startsAt }],
    },
    {
      version: 1,
      status: 'resolved',
      intervals: [{ startsAt: '2026-02-30T00:00:00Z', endsAt: null }],
    },
    { version: 1, status: 'review', reason: 'unknown-money', intervals: [first] },
    { version: 1, status: 'review', reason: '', intervals: [] },
    { version: 1, status: 'resolved', intervals: [{ ...first, benefits: { singlePlayer: true } }] },
  ])
    expect(() => captureEntitlementAccessDefinition(input)).toThrow(
      EntitlementAccessUnavailableError,
    )
})

test('adjacent periods are retained without manufacturing a positive gap or losing the final open end', () => {
  const next = { startsAt: first.endsAt, endsAt: null },
    result = captureEntitlementAccessDefinition({
      version: 1,
      status: 'resolved',
      intervals: [first, next],
    })
  expect(result.definition.intervals).toEqual([first, next])
})

test('the full supported interval set has a bounded canonical body; overflow is rejected before reading items', () => {
  const intervals = Array.from({ length: ENTITLEMENT_ACCESS_INTERVAL_LIMIT }, (_, index) => ({
      startsAt: new Date(Date.UTC(2026, 0, 1) + index * 172_800_000).toISOString(),
      endsAt: new Date(Date.UTC(2026, 0, 1) + index * 172_800_000 + 86_400_000).toISOString(),
    })),
    result = captureEntitlementAccessDefinition({ version: 1, status: 'resolved', intervals })
  expect(result.definition.intervals).toHaveLength(ENTITLEMENT_ACCESS_INTERVAL_LIMIT)
  expect(new TextEncoder().encode(result.body).byteLength).toBeLessThan(
    ENTITLEMENT_ACCESS_DEFINITION_MAX_BYTES,
  )
  const overflow = new Array(ENTITLEMENT_ACCESS_INTERVAL_LIMIT + 1)
  Object.defineProperty(overflow, '0', {
    get() {
      throw new Error('Oversize history was traversed')
    },
  })
  expect(() =>
    captureEntitlementAccessDefinition({ version: 1, status: 'resolved', intervals: overflow }),
  ).toThrow(EntitlementAccessUnavailableError)
})

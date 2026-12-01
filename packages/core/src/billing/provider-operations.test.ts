import { describe, expect, test } from 'bun:test'
import {
  ProviderNotificationRecheckReceiptSchema,
  ProviderNotificationRecheckSchema,
  ProviderOperationsItemSchema,
  ProviderOperationsPageSchema,
  ProviderOperationsQuerySchema,
} from './provider-operations'

const id = '550e8400-e29b-41d4-a716-446655440000'
const instant = '2026-11-30T12:00:00.000Z'
const notification = () => ({
  kind: 'NOTIFICATION',
  id,
  provider: 'EFI',
  state: 'REVIEW',
  requestedVersion: '2',
  completedVersion: '1',
  attempts: 1,
  lastReason: 'SOURCE_MISSING',
  lastReceivedAt: instant,
  lastAttemptAt: instant,
  lastFinishedAt: instant,
  nextAttemptAt: null,
  leaseUntil: null,
})

describe('provider operations wire boundary', () => {
  test.each([
    '',
    'no-number',
    '1e2',
    '01',
    '-1',
    '0',
    '9223372036854775807',
    '9223372036854775808',
  ])('invalid recheck generation returns validation failure without throwing: %s', (version) => {
    expect(
      ProviderNotificationRecheckSchema.safeParse({ expectedVersion: version, requestId: id })
        .success,
    ).toBe(false)
  })
  test('bigint generations remain exact, including values above the safe integer limit', () => {
    expect(
      ProviderNotificationRecheckSchema.parse({
        expectedVersion: '9007199254740993',
        requestId: id,
      }).expectedVersion,
    ).toBe('9007199254740993')
    expect(
      ProviderNotificationRecheckReceiptSchema.parse({
        receiptId: id,
        requestedVersion: '9223372036854775807',
      }).requestedVersion,
    ).toBe('9223372036854775807')
    expect(
      ProviderOperationsQuerySchema.parse({ kind: 'NOTIFICATION', limit: '20', offset: '40' }),
    ).toEqual({ kind: 'NOTIFICATION', limit: 20, offset: 40 })
  })
  test('read response rejects injected sensitive fields, invalid states and malformed generations', () => {
    expect(ProviderOperationsItemSchema.safeParse(notification()).success).toBe(true)
    for (const changes of [
      { token: 'private' },
      { customer: { email: 'buyer@example.invalid' } },
      { requestHash: 'private' },
      { state: 'COMPLETE' },
      { lastReason: 'raw-provider-message' },
      { requestedVersion: 'invalid' },
      { completedVersion: 'invalid' },
      { completedVersion: '2' },
      { requestedVersion: '01' },
      { attempts: -1 },
      { lastReceivedAt: '2026-02-30T12:00:00.000Z' },
    ])
      expect(
        ProviderOperationsItemSchema.safeParse({ ...notification(), ...changes }).success,
      ).toBe(false)
    expect(
      ProviderOperationsPageSchema.safeParse({
        items: [notification()],
        total: 1,
        limit: 20,
        offset: 0,
      }).success,
    ).toBe(true)
    expect(
      ProviderOperationsPageSchema.safeParse({
        items: [notification()],
        total: 0,
        limit: 20,
        offset: 0,
      }).success,
    ).toBe(false)
  })
})

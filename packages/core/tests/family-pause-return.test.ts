import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FamilyPauseFundingRequestSchema,
  FamilyPauseFundingResponseSchema,
} from '../src/family-commerce/pause-return'

function input() {
  return {
    purpose: 'family_pause_funding_v1',
    operationId: randomUUID(),
    consumerId: 'funnel',
    familyId: randomUUID(),
    targets: [
      {
        kind: 'payment',
        paymentId: randomUUID(),
        orderId: randomUUID(),
        chargeId: randomUUID(),
        subscriptionId: null,
      },
    ],
  }
}
test('financiamento exige lote completo com eco, sem extras ou duplicações', () => {
  const request = input()
  expect(FamilyPauseFundingRequestSchema.safeParse(request).success).toBe(true)
  expect(
    FamilyPauseFundingRequestSchema.safeParse({
      ...request,
      targets: [...request.targets, ...request.targets],
    }).success,
  ).toBe(false)
  expect(
    FamilyPauseFundingRequestSchema.safeParse({
      ...request,
      targets: Array.from({ length: 51 }, () => input().targets[0]),
    }).success,
  ).toBe(false)
  expect(
    FamilyPauseFundingRequestSchema.safeParse({ ...request, accountId: randomUUID() }).success,
  ).toBe(false)
  const target = request.targets[0]
  const response = {
    request,
    facts: [
      {
        target,
        resolution: 'found',
        paymentStatus: 'PAID',
        paymentAmountCents: 19700,
        refundState: null,
        paidAt: '2026-12-04T12:00:00.000Z',
        period: null,
        creditState: null,
        creditAppliedAt: null,
        subscriptionStatus: null,
      },
    ],
    checkedAt: '2026-12-04T12:00:00.000Z',
    validUntil: '2026-12-04T12:00:02.000Z',
  }
  expect(FamilyPauseFundingResponseSchema.safeParse(response).success).toBe(true)
  expect(FamilyPauseFundingResponseSchema.safeParse({ ...response, facts: [] }).success).toBe(false)
  expect(
    FamilyPauseFundingResponseSchema.safeParse({
      ...response,
      facts: [{ ...response.facts[0], paymentStatus: null }],
    }).success,
  ).toBe(false)
  expect(
    FamilyPauseFundingResponseSchema.safeParse({
      ...response,
      facts: [{ ...response.facts[0], target: input().targets[0] }],
    }).success,
  ).toBe(false)
  expect(
    FamilyPauseFundingResponseSchema.safeParse({
      ...response,
      validUntil: '2026-12-04T12:00:02.001Z',
    }).success,
  ).toBe(false)
})

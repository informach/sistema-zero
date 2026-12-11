import { expect, test } from 'bun:test'
import {
  FamilyRenewalInspectionSchema,
  FamilyRenewalReviewItemSchema,
  RetryFamilyRenewalSchema,
} from '../src/commerce/family-renewal-review'

test('conferência da renovação vincula contrato, prazo e confirmação sem expor fatos privados', () => {
  const id = crypto.randomUUID()
  const item = {
    operationId: id,
    familyId: crypto.randomUUID(),
    target: {
      orderId: crypto.randomUUID(),
      chargeId: crypto.randomUUID(),
      subscriptionId: crypto.randomUUID(),
    },
    state: 'needs_review',
    requestedAt: '2026-12-11T12:00:00.000Z',
    attempts: 1,
    nextAttemptAt: null,
    workerActive: false,
    issue: 'contract_refused',
  }
  const inspection = {
    inspectionId: crypto.randomUUID(),
    inspectionHash: 'a'.repeat(64),
    snapshot: item,
    contract: 'matched',
    checkedAt: '2026-12-11T12:01:00.000Z',
    expiresAt: '2026-12-11T12:16:00.000Z',
    canRetry: true,
  }
  expect(FamilyRenewalInspectionSchema.safeParse(inspection).success).toBe(true)
  for (const patch of [
    { expiresAt: inspection.checkedAt },
    { expiresAt: '2026-12-11T12:16:00.001Z' },
    { checkedAt: '2026-12-11T11:59:00.000Z' },
    { contract: 'changed' },
    { snapshot: { ...item, workerActive: true } },
    { actorSessionId: id },
  ])
    expect(FamilyRenewalInspectionSchema.safeParse({ ...inspection, ...patch }).success).toBe(false)
  expect(
    FamilyRenewalReviewItemSchema.safeParse({ ...item, recipientAccountIds: [id] }).success,
  ).toBe(false)
  const command = {
    operationId: id,
    inspectionId: inspection.inspectionId,
    inspectionHash: inspection.inspectionHash,
    requestId: crypto.randomUUID(),
    confirmed: true,
  }
  expect(RetryFamilyRenewalSchema.safeParse(command).success).toBe(true)
  expect(RetryFamilyRenewalSchema.safeParse({ ...command, confirmed: false }).success).toBe(false)
  expect(RetryFamilyRenewalSchema.safeParse({ ...command, actorId: id }).success).toBe(false)
})

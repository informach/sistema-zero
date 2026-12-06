import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FAMILY_CASH_ALLOCATION_KEY,
  FamilyCashAllocationSchema,
  FamilyRefundScopeSchema,
  familyCashAllocationCanonical,
  ReferralBonusFactsRequestSchema,
  readFamilyCashAllocation,
} from '../src/commerce/family-refund-attribution'

test('alocação completa e canônica não aceita componentes repetidos, role livre ou caixa fracionado', () => {
  const item = {
      componentId: randomUUID(),
      offerId: randomUUID(),
      role: 'base' as const,
      cashCents: 319000,
    },
    allocation = {
      version: 1 as const,
      familyId: randomUUID(),
      orderId: randomUUID(),
      chargeId: randomUUID(),
      chargeKind: 'one_time' as const,
      components: [item],
    }
  const canonical = familyCashAllocationCanonical(allocation)
  expect(readFamilyCashAllocation({ [FAMILY_CASH_ALLOCATION_KEY]: canonical })).toEqual(allocation)
  expect(() =>
    readFamilyCashAllocation({ [FAMILY_CASH_ALLOCATION_KEY]: JSON.stringify(allocation, null, 2) }),
  ).toThrow()
  for (const components of [
    [item, item],
    [{ ...item, role: 'from-name' }],
    [{ ...item, cashCents: 1.5 }],
  ])
    expect(FamilyCashAllocationSchema.safeParse({ ...allocation, components }).success).toBe(false)
})
test('pedido não escolhe role/hash/classificação e lote não é inventário truncado', () => {
  const scope = {
    kind: 'family_component_v1',
    familyId: randomUUID(),
    orderId: randomUUID(),
    componentId: randomUUID(),
  }
  for (const extra of [
    { role: 'base' },
    { qualification: 'qualified' },
    { allocationHash: '0'.repeat(64) },
  ])
    expect(FamilyRefundScopeSchema.safeParse({ ...scope, ...extra }).success).toBe(false)
  const input = {
    purpose: 'referral_bonus_adjustment_facts_v1',
    operationId: randomUUID(),
    paymentIds: [randomUUID()],
  }
  expect(ReferralBonusFactsRequestSchema.safeParse(input).success).toBe(true)
  expect(
    ReferralBonusFactsRequestSchema.safeParse({
      ...input,
      paymentIds: [...input.paymentIds, ...input.paymentIds],
    }).success,
  ).toBe(false)
  expect(
    ReferralBonusFactsRequestSchema.safeParse({
      ...input,
      paymentIds: Array.from({ length: 51 }, () => randomUUID()),
    }).success,
  ).toBe(false)
})

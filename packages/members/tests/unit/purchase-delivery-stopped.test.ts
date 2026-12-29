/**
 * MP-56: a cobertura de uma assinatura encerrada a pedido, refeita dos períodos pagos em QUALQUER
 * ordem (a conta pura que a entrega fora de ordem usa no banco).
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ComponentFulfillmentCommand } from '@sistemazero/core/commerce/family-order'
import {
  familyGraceAccessEnd,
  PurchasedOfferComponentSchema,
} from '@sistemazero/core/family-commerce'
import {
  purchaseDeliveryPlan,
  stoppedSubscriptionGrants,
} from '../../src/domain/commerce/purchase-delivery'

const monthly = PurchasedOfferComponentSchema.parse({
  id: randomUUID(),
  description: 'Família completa mensal',
  grossCents: 9700,
  discountCents: 0,
  netCents: 9700,
  sourceOffer: {
    productId: randomUUID(),
    offerId: randomUUID(),
    offerRevision: 3,
    termsVersion: 'termos-familia-v2',
    termsSha256: 'c'.repeat(64),
    acceptanceRecordRef: randomUUID(),
    acceptedAt: '2026-12-01T12:01:00.000Z',
  },
  delivery: {
    kind: 'resource_access',
    resources: [
      { kind: 'journey', audience: 'kids' },
      { kind: 'arquipelago', worldRef: 'vagalume' },
    ],
    actions: ['start', 'continue', 'execute', 'read'],
    profileCapacity: 2,
  },
  acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
  duration: { kind: 'billing_cycle', intervalMonths: 1 },
  occurrencePriceAllocations: [],
  billingAgreementRef: randomUUID(),
  autoRenew: true,
  guaranteeDays: 7,
  refundPolicyVersion: 'refund-v1',
  profileAllocationPolicyVersion: 'allocation-v1',
  fulfillmentPolicyVersion: 'fulfillment-v1',
})

const command: ComponentFulfillmentCommand = {
  operationId: randomUUID(),
  orderId: randomUUID(),
  componentId: monthly.id,
  generation: 3,
  snapshotSha256: 'd'.repeat(64),
  component: monthly,
  parentComponent: null,
  beneficiary: { kind: 'family', familyId: randomUUID() },
  fundedAt: '2027-03-20T12:05:00.000Z',
  period: { startsAt: '2027-03-20T12:05:00.000Z', endsAt: '2027-04-20T12:05:00.000Z' },
}
const plan = (() => {
  const value = purchaseDeliveryPlan(command)
  if (value.status !== 'ready') throw new Error('plano não ficou pronto')
  return value
})()
const periods = [
  { startsAt: '2026-12-01T12:05:00.000Z', endsAt: '2027-01-01T12:05:00.000Z' },
  { startsAt: '2027-01-01T12:05:00.000Z', endsAt: '2027-02-01T12:05:00.000Z' },
  // Buraco maior que a carência: o terceiro ciclo veio depois.
  { startsAt: '2027-03-20T12:05:00.000Z', endsAt: '2027-04-20T12:05:00.000Z' },
]
const windows = (grants: ReturnType<typeof stoppedSubscriptionGrants>) =>
  [...new Set((grants ?? []).map((grant) => `${grant.startsAt} → ${grant.endsAt}`))].sort()

describe('MP-56: cobertura da assinatura encerrada a pedido', () => {
  test('carência entre ciclos fica; o maior fim pago corta, sem a carência', () => {
    const grants = stoppedSubscriptionGrants(plan, command, periods, 7)
    expect(windows(grants)).toEqual([
      `2026-12-01T12:05:00.000Z → ${familyGraceAccessEnd('2027-02-01T12:05:00.000Z')}`,
      '2027-03-20T12:05:00.000Z → 2027-04-20T12:05:00.000Z',
    ])
    // Dois recursos, dois trechos cada; todos na versão pedida, com ids estáveis.
    expect(grants).toHaveLength(4)
    expect(new Set(grants?.map((grant) => grant.source.version))).toEqual(new Set([7]))
    expect(stoppedSubscriptionGrants(plan, command, periods, 7)).toEqual(grants)
  })

  test('a ordem dos períodos não muda nada', () => {
    const expected = windows(stoppedSubscriptionGrants(plan, command, periods, 2))
    for (const order of [
      [2, 1, 0],
      [1, 2, 0],
      [0, 2, 1],
    ])
      expect(
        windows(
          stoppedSubscriptionGrants(
            plan,
            command,
            order.map((index) => periods[index]!),
            2,
          ),
        ),
      ).toEqual(expected)
  })

  test('a cobertura vigente (até de antes dos períodos gravados) nunca diminui', () => {
    const legacy = {
      ...plan.grants[0]!,
      startsAt: '2026-10-01T12:05:00.000Z',
      endsAt: '2026-11-01T12:05:00.000Z',
    }
    const grants = stoppedSubscriptionGrants(plan, command, periods, 3, [legacy])
    expect(windows(grants)).toContain('2026-10-01T12:05:00.000Z → 2026-11-01T12:05:00.000Z')
    // Nada passa do maior fim pago, mesmo com a cobertura vigente.
    const beyond = {
      ...legacy,
      startsAt: '2027-04-01T00:00:00.000Z',
      endsAt: '2027-06-01T00:00:00.000Z',
    }
    expect(windows(stoppedSubscriptionGrants(plan, command, periods, 3, [beyond])).at(-1)).toBe(
      '2027-03-20T12:05:00.000Z → 2027-04-20T12:05:00.000Z',
    )
  })

  test('sem período pago, nada a entregar', () => {
    expect(stoppedSubscriptionGrants(plan, command, [], 1)).toBeNull()
  })

  test('MP-56: a criança extra que acompanha a mensalidade tem a mesma carência entre ciclos da base', () => {
    // A extra de uma base vigente: na entrega de sempre ela termina no fim pago mais a carência.
    // Depois do encerramento, refeita pelos períodos dela, a carência antes do buraco continua.
    const baseLicense = randomUUID()
    const extra = PurchasedOfferComponentSchema.parse({
      ...monthly,
      id: randomUUID(),
      description: 'Criança extra mensal',
      grossCents: 4990,
      netCents: 4990,
      delivery: {
        kind: 'family_profile_extension',
        parent: {
          kind: 'existing_family_license',
          licenseId: baseLicense,
          expectedLicenseVersion: 2,
        },
        additionalProfiles: 1,
        allocation: { kind: 'pending_selection' },
      },
      duration: {
        kind: 'co_termed',
        parentComponentId: baseLicense,
        parentContractVersion: 2,
        endsAt: '2027-04-20T12:05:00.000Z',
      },
      billingAgreementRef: null,
      autoRenew: false,
    })
    const extraCommand = { ...command, componentId: extra.id, component: extra }
    expect(windows(stoppedSubscriptionGrants(plan, extraCommand, periods, 4))).toEqual(
      windows(stoppedSubscriptionGrants(plan, command, periods, 4)),
    )
  })
})

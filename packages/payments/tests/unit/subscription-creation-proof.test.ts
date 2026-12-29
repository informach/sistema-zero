import { expect, test } from 'bun:test'
import { parseCreateSubscriptionResponse } from '../../src/infrastructure/gateways/efi/efi-cobrancas.mapper'
import { parseFirstSubscriptionCharge } from '../../src/infrastructure/gateways/efi/subscription-creation-proof'

test('somente primeira cobrança explícita/unívoca da criação produz identidade', () => {
  for (const data of [
    { charge_id: 900, status: 'approved' },
    { charge: { charge_id: 900, status: 'approved' } },
    { charges: [{ charge_id: 900, status: 'approved' }] },
    { charge: { id: 900, status: 'approved' }, first_execution: '30/11/2026' },
  ])
    expect(parseFirstSubscriptionCharge({ data })).toEqual({ chargeId: '900', status: 'approved' })
  for (const data of [
    { charges: [{ charge_id: 900 }, { charge_id: 901 }] },
    { charge: { id: 900, charge_id: 901 } },
    { first_execution: { charge_id: 900, status: 'approved' } },
    { charges: [] },
    { charge_id: -1 },
    { charge_id: 900, charge: { charge_id: 901 } },
    { charge_id: 900, status: 'approved', charge: { charge_id: 900, status: 'unpaid' } },
  ]) {
    expect(parseFirstSubscriptionCharge({ data })).toBeUndefined()
    // An ambiguous first charge must not lose the known subscription or trigger a new POST.
    expect(
      parseCreateSubscriptionResponse({ data: { ...data, subscription_id: 500, status: 'active' } })
        .subscriptionId,
    ).toBe('500')
    expect(
      parseCreateSubscriptionResponse({ data: { ...data, subscription_id: 500, status: 'active' } })
        .firstChargeId,
    ).toBeUndefined()
  }
})

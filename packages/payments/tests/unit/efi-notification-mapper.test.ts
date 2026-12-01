import { expect, test } from 'bun:test'
import { ProviderCreationEvidenceError } from '../../src/domain/ports/provider-creation-observation'
import { parseProviderNotification } from '../../src/infrastructure/gateways/efi/efi-notification.mapper'

const localReference = '4edf0c09-21fd-4483-868e-4cb3a81db922'

test('documented notification keeps parent and child candidates without trusting a token payment status or amount', () => {
  const result = parseProviderNotification({
    code: 200,
    data: [
      {
        type: 'subscription',
        identifiers: { subscription_id: 81 },
        custom_id: localReference,
        status: { current: 'active' },
      },
      {
        type: 'subscription_charge',
        identifiers: { subscription_id: 81, charge_id: 391 },
        custom_id: null,
        status: { current: 'paid' },
        value: 1,
      },
      {
        type: 'subscription_charge',
        identifiers: { subscription_id: 81, charge_id: 391 },
        custom_id: null,
        status: { current: 'refunded' },
        value: 99999,
      },
    ],
  })
  expect(result.subscriptions).toEqual([{ subscriptionId: '81', localReference }])
  expect(result.entries).toEqual([{ chargeId: '391', subscriptionId: '81' }])
  expect(result.chargeIds).toEqual(['391'])
  expect(JSON.stringify(result)).not.toContain('paid')
  expect(JSON.stringify(result)).not.toContain('99999')
})

test('parent and invoice local references retain their own scopes', () => {
  const childReference = 'c73280a9-7ddd-457a-82c3-d65283171237'
  const result = parseProviderNotification({
    data: [
      { type: 'subscription', identifiers: { subscription_id: 81 }, custom_id: localReference },
      {
        type: 'subscription_charge',
        identifiers: { subscription_id: 81, charge_id: 391 },
        custom_id: childReference,
      },
    ],
  })
  expect(result.subscriptions).toEqual([{ subscriptionId: '81', localReference }])
  expect(result.entries).toEqual([
    { chargeId: '391', subscriptionId: '81', localReference: childReference },
  ])
})

test('a subscription-only token retains the actual parent identity without inventing a charge', () => {
  const result = parseProviderNotification({
    data: [
      { type: 'subscription', identifiers: { subscription_id: 81 }, custom_id: localReference },
    ],
  })
  expect(result.chargeIds).toEqual([])
  expect(result.entries).toEqual([])
  expect(result.subscriptions).toEqual([{ subscriptionId: '81', localReference }])
})

test('conflicting history is explicit, never resolved by first or last entry', () => {
  const data = [
    { identifiers: { subscription_id: 81, charge_id: 391 }, custom_id: localReference },
    { identifiers: { subscription_id: 82, charge_id: 391 }, custom_id: localReference },
    { identifiers: { subscription_id: 81 }, custom_id: localReference },
    { identifiers: { subscription_id: 81 }, custom_id: 'another-reference' },
  ]
  for (const values of [data, data.toReversed()]) {
    const result = parseProviderNotification({ data: values })
    expect(result.entries).toEqual([
      { chargeId: '391', subscriptionId: undefined, referenceConflict: true },
    ])
    expect(result.subscriptions?.find((entry) => entry.subscriptionId === '81')).toEqual({
      subscriptionId: '81',
      referenceConflict: true,
    })
  }
})

test('invalid, unsafe or contradictory identities do not become provider lookup candidates', () => {
  for (const charge_id of [0, -1, 1.1, Number.MAX_SAFE_INTEGER + 1, '', ' 391', '../391', [], {}])
    expect(() => parseProviderNotification({ data: [{ identifiers: { charge_id } }] })).toThrow(
      ProviderCreationEvidenceError,
    )
  expect(() =>
    parseProviderNotification({ data: [{ identifiers: { charge_id: 391 }, charge_id: 392 }] }),
  ).toThrow(ProviderCreationEvidenceError)
  expect(() =>
    parseProviderNotification({ data: [{ identifiers: { subscription_id: -1 } }] }),
  ).toThrow(ProviderCreationEvidenceError)
  expect(
    parseProviderNotification({ data: [{ identifiers: { charge_id: '9007199254740993' } }] })
      .chargeIds,
  ).toEqual(['9007199254740993'])
})

test('references, history and raw format are bounded before recovery reads', () => {
  for (const raw of [
    null,
    [],
    {},
    { code: 500, data: [] },
    { data: {} },
    { data: [null] },
    { data: [{}] },
    { data: Array.from({ length: 4097 }, () => ({ identifiers: { charge_id: 391 } })) },
  ])
    expect(() => parseProviderNotification(raw)).toThrow(ProviderCreationEvidenceError)
  for (const custom_id of [3, {}, 'x'.repeat(257), 'line\ncontrol'])
    expect(() =>
      parseProviderNotification({ data: [{ identifiers: { charge_id: 391 }, custom_id }] }),
    ).toThrow(ProviderCreationEvidenceError)
  for (const type of [['charge'], {}, 'unknown', 'carnet'])
    expect(() =>
      parseProviderNotification({ data: [{ identifiers: { charge_id: 391 }, type }] }),
    ).toThrow(ProviderCreationEvidenceError)
  expect(parseProviderNotification({ data: [] })).toEqual({
    chargeIds: [],
    entries: [],
    subscriptions: [],
  })
})

import { describe, expect, test } from 'bun:test'
import { PAYMENT_KINDS, paymentKindOf } from '../../src/domain/payment/payment-kind'
import { PAYMENT_KIND_TABLE } from '../fakes/payment-kind-table'

describe('paymentKindOf', () => {
  for (const row of PAYMENT_KIND_TABLE)
    test(row.name, () => {
      expect(paymentKindOf(row)).toBe(row.kind)
    })

  test('a tabela cobre os quatro tipos', () => {
    expect(new Set(PAYMENT_KIND_TABLE.map((row) => row.kind))).toEqual(new Set(PAYMENT_KINDS))
  })
})

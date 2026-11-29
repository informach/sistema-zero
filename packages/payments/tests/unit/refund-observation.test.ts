import { describe, expect, test } from 'bun:test'
import { readCardRefundObservation } from '../../src/infrastructure/gateways/efi/refund-observation'

describe('review009: prova estrita de devolução do cartão', () => {
  test('não presume o charge_id ausente a partir do pedido', () => {
    expect(() => readCardRefundObservation({ data: { total: 1000, status: 'refunded' } })).toThrow()
  })
  test('999.6 centavos não viram 1000 por arredondamento', () => {
    expect(() =>
      readCardRefundObservation({ data: { charge_id: 123, total: 999.6, status: 'refunded' } }),
    ).toThrow()
    expect(() =>
      readCardRefundObservation({ data: { charge_id: 123, total: '999.6', status: 'refunded' } }),
    ).toThrow()
  })
  test('somente ID explícito e valor inteiro são observações financeiras válidas', () => {
    expect(
      readCardRefundObservation({ data: { charge_id: 123, total: 1000, status: 'refunded' } }),
    ).toEqual({
      providerRefundId: '123',
      amountInCents: 1000n,
      status: 'REFUNDED',
    })
  })
})

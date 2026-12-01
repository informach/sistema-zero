import { describe, expect, test } from 'bun:test'
import { notificationFailure } from '../../src/application/provider-notification-outcome'
import { readSettlementCharge } from '../../src/application/settlement/read-settlement-charge'
import {
  parseCreatedCharge,
  parseCreatedPix,
  parseCreatedSubscription,
} from '../../src/infrastructure/gateways/efi/efi-creation-observation'
import { FakePixGateway } from '../fakes/in-memory'

const localReference = '4edf0c09-21fd-4483-868e-4cb3a81db922'
function card() {
  return {
    data: {
      charge_id: 391,
      custom_id: localReference,
      total: 2700,
      status: 'approved',
      items: [{ value: 1350, amount: 2 }],
      payment: { method: 'credit_card', created_at: '2026-11-30 10:00:00' },
    },
  }
}
function subscription() {
  return {
    data: {
      subscription_id: 81,
      custom_id: localReference,
      value: 9700,
      status: 'active',
      payment_method: 'credit_card',
      plan: { plan_id: 3, interval: 1, repeats: null },
    },
  }
}
const txid = localReference.replaceAll('-', '')
function pix() {
  return {
    txid,
    status: 'CONCLUIDA',
    valor: { original: '27.00' },
    pix: [{ valor: '27.00', horario: '2026-11-30T13:00:00.000Z' }],
  }
}

describe('strict creation observations from Efí', () => {
  test.each([
    'EM_PROCESSAMENTO',
    'DEVOLVIDO',
    'NAO_REALIZADO',
  ])('Pix refund %s remains explicit review, never full-refund or paid proof', async (status) => {
    const observation = parseCreatedPix(
      {
        ...pix(),
        pix: [{ ...pix().pix[0], devolucoes: [{ id: 'refund1', valor: '1.00', status }] }],
      },
      txid,
    )
    expect(observation.reviewReason).toBe('REFUND_OBSERVED')
    expect(observation.status).toBe('PAID')
    expect(observation.paidAt).toBeNull()
    const gateway = new FakePixGateway()
    gateway.observeCreatedCharge = async () => observation
    await expect(readSettlementCharge(gateway, { method: 'PIX', id: txid })).rejects.toMatchObject({
      code: 'PROVIDER_FINANCIAL_REVIEW_REQUIRED',
      reason: 'REFUND_OBSERVED',
    })
  })
  test('review never substitutes for identity validation', async () => {
    const gateway = new FakePixGateway()
    gateway.observeCreatedCharge = async () => ({
      ...parseCreatedCharge({ data: { ...card().data, status: 'refunded' } }, '391'),
      providerPaymentId: '392',
    })
    await expect(
      readSettlementCharge(gateway, { method: 'CREDIT_CARD', id: '391' }),
    ).rejects.toMatchObject({
      code: 'PROVIDER_CREATION_EVIDENCE_INVALID',
    })
  })
  test('a malformed refund cannot be sanitized into an absent warning or accepted receipt', () => {
    for (const refund of [
      { id: 'refund1', valor: '1.00', status: ['DEVOLVIDO'] },
      { id: 'refund1', valor: '1.00', status: 'UNKNOWN' },
      { id: '../refund1', valor: '1.00', status: 'DEVOLVIDO' },
      { id: 'refund1', valor: '27.01', status: 'DEVOLVIDO' },
      { id: 'refund1', valor: 1, status: 'DEVOLVIDO' },
    ])
      expect(() =>
        parseCreatedPix(
          {
            ...pix(),
            pix: [{ ...pix().pix[0], devolucoes: [refund] }],
          },
          txid,
        ),
      ).toThrow()
  })
  test.each([
    ['settled', 'MANUAL_SETTLEMENT'],
    ['contested', 'CONTESTED'],
    ['refunded', 'REFUND_OBSERVED'],
  ] as const)('preserves native %s as explicit review without inventing its effective date', async (status, reason) => {
    const raw = { data: { ...card().data, status, paid_at: '2026-11-30T13:00:00Z' } }
    const observation = parseCreatedCharge(raw, '391')
    expect(observation.reviewReason).toBe(reason)
    expect(observation.paidAt).toBeNull()
    const gateway = new FakePixGateway()
    gateway.observeCreatedCharge = async () => observation
    let failure: unknown
    try {
      await readSettlementCharge(gateway, { method: 'CREDIT_CARD', id: '391' })
    } catch (error) {
      failure = error
    }
    expect(failure).toMatchObject({ code: 'PROVIDER_FINANCIAL_REVIEW_REQUIRED', reason })
    expect(notificationFailure(failure)).toEqual({
      kind: 'REVIEW',
      reason:
        reason === 'MANUAL_SETTLEMENT' ? 'PROVIDER_EVIDENCE_INVALID' : 'REFUND_REQUIRES_REVIEW',
    })
  })
  test.each([
    'banking_billet',
    'credit_card',
  ] as const)('manual settled is not actual paid evidence for %s even with a recorded date', async (method) => {
    const raw = {
      data: {
        ...card().data,
        status: 'settled',
        paid_at: '2026-11-30T13:00:00.000Z',
        payment: { method, created_at: '2026-11-30T13:00:00.000Z' },
        history: [{ status: 'settled', created_at: '2026-11-30T13:00:00.000Z' }],
      },
    }
    const observation = parseCreatedCharge(raw, '391')
    expect(observation.providerPaymentId).toBe('391')
    expect(observation.localReference).toBe(localReference)
    expect(observation.paidAt).toBeNull()
    const gateway = new FakePixGateway()
    gateway.observeCreatedCharge = async () => parseCreatedCharge(raw, '391')
    await expect(
      readSettlementCharge(gateway, {
        method: method === 'banking_billet' ? 'BOLETO' : 'CREDIT_CARD',
        id: '391',
      }),
    ).rejects.toMatchObject({
      code: 'PROVIDER_FINANCIAL_REVIEW_REQUIRED',
      reason: 'MANUAL_SETTLEMENT',
    })
    expect(gateway.createdCount + gateway.boletoCreatedCount + gateway.cardCreatedCount).toBe(0)
  })
  test('a manual history entry cannot supply or conflict with the actual later paid instant', () => {
    const raw = {
      data: {
        ...card().data,
        status: 'paid',
        payment: { method: 'banking_billet' },
        history: [{ status: 'settled', created_at: '2026-11-29T13:00:00.000Z' }],
      },
    }
    expect(parseCreatedCharge(raw, '391').paidAt).toBeNull()
    raw.data.history.push({ status: 'paid', created_at: '2026-11-30T13:00:00.000Z' })
    expect(parseCreatedCharge(raw, '391').paidAt).toEqual(new Date('2026-11-30T13:00:00.000Z'))
  })
  test('recovers payable instructions and Pix expiry only from the recorded provider response', () => {
    const observed = parseCreatedPix(
      {
        ...pix(),
        status: 'ATIVA',
        pix: [],
        pixCopiaECola: '000201-PROVIDER-COPY-CODE',
        loc: { id: 891 },
        calendario: { criacao: '2026-11-30T13:00:00.000Z', expiracao: 3600 },
      },
      txid,
    )
    expect(observed.pixQrCode).toEqual({
      copiaECola: '000201-PROVIDER-COPY-CODE',
      locationId: '891',
    })
    expect(observed.expiresAt).toEqual(new Date('2026-11-30T14:00:00.000Z'))
    expect(parseCreatedPix(pix(), txid).pixQrCode).toBeUndefined()
    expect(parseCreatedPix(pix(), txid).expiresAt).toBeUndefined()
    const boleto = parseCreatedCharge(
      {
        data: {
          ...card().data,
          status: 'waiting',
          payment: {
            method: 'banking_billet',
            banking_billet: {
              barcode: '00190.00009 01234.567890 12345.678901 1 99990000002700',
              pdf: { charge: 'https://download.efipay.com.br/boleto.pdf' },
              expire_at: '2026-12-03',
            },
          },
        },
      },
      '391',
    )
    expect(boleto.boleto).toEqual({
      barcode: '00190.00009 01234.567890 12345.678901 1 99990000002700',
      digitableLine: '00190.00009 01234.567890 12345.678901 1 99990000002700',
      pdfUrl: 'https://download.efipay.com.br/boleto.pdf',
    })
    expect(boleto.expiresAt).toBeUndefined() // A civil due date is not a source timestamp.
  })

  test('invalid or executable payment instructions are never retained', () => {
    for (const pixCopiaECola of ['', 3, 'code\ncontrol', 'x'.repeat(4097)])
      expect(() => parseCreatedPix({ ...pix(), pixCopiaECola }, txid)).toThrow()
    for (const expiracao of [0, -1, 1.5, '3600', Number.MAX_SAFE_INTEGER])
      expect(() =>
        parseCreatedPix(
          { ...pix(), calendario: { criacao: '2026-11-30T13:00:00Z', expiracao } },
          txid,
        ),
      ).toThrow()
    expect(() =>
      parseCreatedPix(
        { ...pix(), calendario: { criacao: '2026-11-30 13:00:00', expiracao: 3600 } },
        txid,
      ),
    ).toThrow()
    expect(() =>
      parseCreatedCharge(
        {
          data: {
            ...card().data,
            payment: {
              method: 'banking_billet',
              banking_billet: { barcode: '123', pdf: { charge: 'javascript:alert(1)' } },
            },
          },
        },
        '391',
      ),
    ).toThrow()
  })
  test('keeps only source facts and parses the recorded São Paulo timestamp', () => {
    expect(parseCreatedCharge(card(), '391')).toEqual({
      providerPaymentId: '391',
      localReference,
      method: 'CREDIT_CARD',
      currency: 'BRL',
      amountInCents: 2700n,
      status: 'PAID',
      paidAt: new Date('2026-11-30T13:00:00.000Z'),
    })
    expect(parseCreatedSubscription(subscription(), '81')).toEqual({
      providerSubscriptionId: '81',
      localReference,
      method: 'CREDIT_CARD',
      currency: 'BRL',
      amountInCents: 9700n,
      status: 'ACTIVE',
      planId: '3',
      intervalMonths: 1,
      repeats: null,
    })
    expect(parseCreatedPix(pix(), txid)).toEqual({
      providerPaymentId: txid,
      localReference: txid,
      method: 'PIX',
      currency: 'BRL',
      amountInCents: 2700n,
      status: 'PAID',
      paidAt: new Date('2026-11-30T13:00:00.000Z'),
    })
  })

  test('refuses absent and mismatched identities instead of falling back to the request', () => {
    for (const charge_id of [
      undefined,
      null,
      392,
      0,
      -1,
      391.1,
      Number.MAX_SAFE_INTEGER + 1,
      '391.0',
      ' 391',
    ])
      expect(() => parseCreatedCharge({ data: { ...card().data, charge_id } }, '391')).toThrow()
    for (const subscription_id of [undefined, null, 82])
      expect(() =>
        parseCreatedSubscription({ data: { ...subscription().data, subscription_id } }, '81'),
      ).toThrow()
    expect(() => parseCreatedPix({ ...pix(), txid: 'another-txid' }, txid)).toThrow()
  })

  test('validates exact principal items and never rounds malformed cents or quantity', () => {
    for (const value of [
      undefined,
      null,
      -1,
      0,
      1349.9,
      '1350.0',
      '1350x',
      Number.MAX_SAFE_INTEGER + 1,
    ])
      expect(() =>
        parseCreatedCharge({ data: { ...card().data, items: [{ value, amount: 2 }] } }, '391'),
      ).toThrow()
    for (const amount of [undefined, null, 0, -1, 1.5])
      expect(() =>
        parseCreatedCharge({ data: { ...card().data, items: [{ value: 1350, amount }] } }, '391'),
      ).toThrow()
    expect(() => parseCreatedCharge({ data: { ...card().data, items: [] } }, '391')).toThrow()
    expect(() =>
      parseCreatedCharge(
        { data: { ...card().data, items: [{ value: Number.MAX_SAFE_INTEGER, amount: 2 }] } },
        '391',
      ),
    ).toThrow()
    const boleto = {
      ...card().data,
      total: 2800,
      status: 'paid',
      payment: { method: 'banking_billet' },
    }
    expect(parseCreatedCharge({ data: boleto }, '391').amountInCents).toBe(2700n)
  })

  test('missing reference, method or payment date stays unknown, without guessing from history order', () => {
    const data = {
      ...card().data,
      custom_id: undefined,
      payment: undefined,
      history: [{ created_at: '2026-11-30 10:00:00', message: 'Paid today' }],
    }
    const observed = parseCreatedCharge({ data }, '391')
    expect(observed.localReference).toBeNull()
    expect(observed.method).toBeNull()
    expect(observed.paidAt).toBeNull()
    expect(observed.status).toBe('PENDING')
    const first = parseCreatedCharge({ data: { ...data, status: 'paid' } }, '391')
    expect(first.paidAt).toBeNull()
    expect(first.status).toBe('PAID')
  })

  test('refuses invalid dates, explicit currency mismatch, foreign methods and unknown statuses', () => {
    for (const created_at of ['2026-02-31 10:00:00', '2026-02-31T10:00:00Z', 'garbage', 0])
      expect(() =>
        parseCreatedCharge(
          { data: { ...card().data, payment: { method: 'credit_card', created_at } } },
          '391',
        ),
      ).toThrow()
    expect(() => parseCreatedCharge({ data: { ...card().data, currency: 'USD' } }, '391')).toThrow()
    expect(() =>
      parseCreatedCharge({ data: { ...card().data, payment: { method: 'paypal' } } }, '391'),
    ).toThrow()
    expect(() =>
      parseCreatedCharge({ data: { ...card().data, status: 'surprise' } }, '391'),
    ).toThrow()
    expect(() =>
      parseCreatedSubscription({ data: { ...subscription().data, plan: {} } }, '81'),
    ).toThrow()
    expect(() =>
      parseCreatedSubscription({ data: { ...subscription().data, value: '9699.9' } }, '81'),
    ).toThrow()
  })

  test('card total and fractional timestamps remain exact', () => {
    expect(() => parseCreatedCharge({ data: { ...card().data, total: 1 } }, '391')).toThrow()
    const exact = parseCreatedCharge(
      {
        data: {
          ...card().data,
          payment: { ...card().data.payment, created_at: '2026-11-30 10:00:00.123' },
        },
      },
      '391',
    )
    expect(exact.paidAt?.toISOString()).toBe('2026-11-30T13:00:00.123Z')
    const largeId = '9007199254740993'
    expect(
      parseCreatedCharge({ data: { ...card().data, charge_id: largeId } }, largeId)
        .providerPaymentId,
    ).toBe(largeId)
  })

  test('Pix never rounds its amount, fabricates a payment instant or ignores refund evidence', () => {
    expect(() =>
      parseCreatedPix(
        { ...pix(), pix: [{ valor: '27.00', horario: '2026-11-30 13:00:00' }] },
        txid,
      ),
    ).toThrow()
    for (const original of ['26.999', '27x', 27, '-27.00'])
      expect(() => parseCreatedPix({ ...pix(), valor: { original } }, txid)).toThrow()
    expect(parseCreatedPix({ ...pix(), pix: [] }, txid).paidAt).toBeNull()
    expect(() =>
      parseCreatedPix(
        { ...pix(), pix: [{ valor: '26.99', horario: '2026-11-30T13:00:00Z' }] },
        txid,
      ),
    ).toThrow()
    expect(() =>
      parseCreatedPix(
        { ...pix(), pix: [{ ...pix().pix[0], devolucoes: [{ status: 'DEVOLVIDO' }] }] },
        txid,
      ),
    ).toThrow()
  })
})

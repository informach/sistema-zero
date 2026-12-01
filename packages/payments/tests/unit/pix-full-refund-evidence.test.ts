import { expect, test } from 'bun:test'
import { NativeFullRefundEvidenceSchema } from '../../src/domain/payment/provider-full-refund-evidence'
import { assessPixFullRefund as assessNativePixFullRefund } from '../../src/infrastructure/gateways/efi/pix-full-refund-evidence'

const txid = '4edf0c0921fd4483868e4cb3a81db922'
const e2e = 'E12345678202009091221abcdef12345'
const rtr = 'D12345678202009091000abcde123456'
const paidAt = '2026-11-29T12:00:00.000Z'
const settledAt = '2026-11-30T12:00:00.000Z'
const assessPixFullRefund = (raw: unknown, expectedTxid: string) =>
  assessNativePixFullRefund(raw, expectedTxid, new Date('2026-12-01T00:00:00.000Z'))
function fixture() {
  return {
    txid,
    status: 'CONCLUIDA',
    valor: { original: '27.00' },
    pix: [
      {
        endToEndId: e2e,
        valor: '27.00',
        horario: paidAt,
        devolucoes: [
          {
            id: 'refund1',
            rtrId: rtr,
            valor: '27.00',
            status: 'DEVOLVIDO',
            horario: { solicitacao: '2026-11-30T11:59:00.000Z', liquidacao: settledAt },
          },
        ],
      },
    ],
  }
}

test('an actual full liquidation conserves native source, exact money and monetary time without contact', () => {
  const raw = { ...fixture(), devedor: { nome: 'private', cpf: 'never-serialize' } }
  const result = assessPixFullRefund(raw, txid)
  expect(result.kind).toBe('CONFIRMED')
  if (result.kind !== 'CONFIRMED') throw new Error('Expected actual full refund')
  expect(result.evidence).toMatchObject({
    provider: 'EFI',
    method: 'PIX',
    providerPaymentId: txid,
    amountInCents: '2700',
    refundedAt: settledAt,
    providerRefundId: rtr,
  })
  expect(result.evidence.receipts[0]).toMatchObject({
    endToEndId: e2e,
    paidAt,
    amountInCents: '2700',
    refunds: [{ id: 'refund1', rtrId: rtr, amountInCents: '2700', settledAt }],
  })
  expect(JSON.stringify(result)).not.toContain('private')
  expect(JSON.stringify(result)).not.toContain('never-serialize')
})

test.each([
  'EM_PROCESSAMENTO',
  'NAO_REALIZADO',
])('%s never counts as actual returned money', (status) => {
  const raw = fixture()
  raw.pix[0]!.devolucoes[0]!.status = status
  expect(assessPixFullRefund(raw, txid).kind).toBe('UNCONFIRMED')
})

test('partial liquidations combine only when their exact sum actually reaches the full receipt', () => {
  const raw = fixture(),
    receipt = raw.pix[0]!,
    refund = receipt.devolucoes[0]!
  refund.valor = '13.50'
  expect(assessPixFullRefund(raw, txid).kind).toBe('UNCONFIRMED')
  receipt.devolucoes.push({
    ...refund,
    id: 'refund2',
    rtrId: 'D12345678202009091000abcde123457',
    horario: { solicitacao: refund.horario.solicitacao, liquidacao: '2026-11-30T13:00:00.000Z' },
  })
  const result = assessPixFullRefund(raw, txid)
  expect(result.kind).toBe('CONFIRMED')
  if (result.kind !== 'CONFIRMED') throw new Error('Expected actual integral sum')
  expect(result.evidence.refundedAt).toBe('2026-11-30T13:00:00.000Z')
  expect(result.evidence.providerRefundId).toBe('D12345678202009091000abcde123457')
  receipt.devolucoes.reverse()
  expect(assessPixFullRefund(raw, txid)).toEqual(result)
})

test('multiple native receipts must each be fully returned; the same API id can belong to different receipts', () => {
  const raw = fixture(),
    first = raw.pix[0]!
  first.valor = '13.50'
  first.devolucoes[0]!.valor = '13.50'
  raw.pix.push({
    ...structuredClone(first),
    endToEndId: 'E12345678202009091221abcdef12346',
    devolucoes: [{ ...first.devolucoes[0]!, rtrId: 'D12345678202009091000abcde123457' }],
  })
  const result = assessPixFullRefund(raw, txid)
  expect(result.kind).toBe('CONFIRMED')
  raw.pix.reverse()
  expect(assessPixFullRefund(raw, txid)).toEqual(result)
  raw.pix[0]!.devolucoes[0]!.valor = '13.49'
  expect(assessPixFullRefund(raw, txid).kind).toBe('UNCONFIRMED')
})

test.each([
  { ...fixture(), txid: '5edf0c0921fd4483868e4cb3a81db922' },
  { ...fixture(), status: 'ATIVA' },
  { ...fixture(), valor: { original: '26.00' } },
  { ...fixture(), pix: [...fixture().pix, ...fixture().pix] },
  { ...fixture(), pix: [{ ...fixture().pix[0], horario: undefined }] },
  {
    ...fixture(),
    pix: [
      {
        ...fixture().pix[0],
        devolucoes: [{ ...fixture().pix[0]!.devolucoes[0], horario: { solicitacao: settledAt } }],
      },
    ],
  },
  {
    ...fixture(),
    pix: [
      {
        ...fixture().pix[0],
        devolucoes: [
          {
            ...fixture().pix[0]!.devolucoes[0],
            horario: { liquidacao: '2026-11-28T00:00:00.000Z' },
          },
        ],
      },
    ],
  },
  {
    ...fixture(),
    pix: [
      {
        ...fixture().pix[0],
        devolucoes: [
          {
            ...fixture().pix[0]!.devolucoes[0],
            horario: { liquidacao: '2026-02-30T00:00:00.000Z' },
          },
        ],
      },
    ],
  },
  {
    ...fixture(),
    pix: [
      {
        ...fixture().pix[0],
        devolucoes: [{ ...fixture().pix[0]!.devolucoes[0], valor: '27.001' }],
      },
    ],
  },
])('invalid source, principal, duplication or absent effective time cannot prove an integral refund', (raw) => {
  expect(assessPixFullRefund(raw, txid).kind).toBe('UNCONFIRMED')
})

test('duplicates, over-refunds and cumulative capacity never become integral money by truncation', () => {
  const raw = fixture(),
    receipt = raw.pix[0]!,
    first = receipt.devolucoes[0]!
  receipt.devolucoes.push(structuredClone(first))
  expect(assessPixFullRefund(raw, txid).kind).toBe('UNCONFIRMED')
  receipt.devolucoes[1]!.id = 'otherId'
  expect(assessPixFullRefund(raw, txid).kind).toBe('UNCONFIRMED')
  receipt.devolucoes[1]!.rtrId = 'D12345678202009091000abcde123457'
  expect(assessPixFullRefund(raw, txid).kind).toBe('UNCONFIRMED')
  receipt.devolucoes = Array.from({ length: 101 }, () => structuredClone(first))
  expect(assessPixFullRefund(raw, txid)).toEqual({
    kind: 'UNCONFIRMED',
    reason: 'CAPACITY_EXCEEDED',
  })
})

test('capacity is cumulative across receipts, without accepting an individually valid prefix', () => {
  const raw = fixture(),
    first = raw.pix[0]!
  first.devolucoes = Array.from({ length: 60 }, (_, index) => ({
    ...first.devolucoes[0]!,
    id: `refund${index}`,
    rtrId: String(index + 1).padStart(32, '0'),
    valor: '0.45',
  }))
  const second = structuredClone(first)
  second.endToEndId = 'E12345678202009091221abcdef12346'
  second.devolucoes = second.devolucoes.map((item, index) => ({
    ...item,
    rtrId: String(index + 61).padStart(32, '0'),
  }))
  raw.valor.original = '54.00'
  raw.pix.push(second)
  expect(assessPixFullRefund(raw, txid)).toEqual({
    kind: 'UNCONFIRMED',
    reason: 'CAPACITY_EXCEEDED',
  })
})

test('offsets normalize to the same actual instants without mutating the raw receipt', () => {
  const raw = fixture(),
    original = assessPixFullRefund(raw, txid)
  raw.pix[0]!.horario = '2026-11-29T09:00:00-03:00'
  raw.pix[0]!.devolucoes[0]!.horario = {
    solicitacao: '2026-11-30T08:59:00-03:00',
    liquidacao: '2026-11-30T09:00:00-03:00',
  }
  const before = structuredClone(raw)
  expect(assessPixFullRefund(raw, txid)).toEqual(original)
  expect(raw).toEqual(before)
})

test('a future liquidation or invalid observation clock cannot be confirmed by borrowing another time', () => {
  for (const observedAt of [new Date('2026-11-30T11:59:59.999Z'), new Date('invalid')])
    expect(assessNativePixFullRefund(fixture(), txid, observedAt)).toEqual({
      kind: 'UNCONFIRMED',
      reason: 'TIME_UNAVAILABLE',
    })
  expect(assessNativePixFullRefund(fixture(), txid, new Date(settledAt)).kind).toBe('CONFIRMED')
})

test('persisted native evidence is strict, coherent and rejects malformed money without a BigInt exception', () => {
  const result = assessPixFullRefund(fixture(), txid)
  if (result.kind !== 'CONFIRMED') throw new Error('Expected native evidence')
  for (const value of [
    { ...result.evidence, amountInCents: 'not-money' },
    { ...result.evidence, amountInCents: '2701' },
    { ...result.evidence, amountInCents: '1000000000000' },
    { ...result.evidence, refundedAt: paidAt },
    { ...result.evidence, providerRefundId: 'D12345678202009091000abcde123457' },
    { ...result.evidence, customer: 'not-part-of-evidence' },
    { ...result.evidence, receipts: [...result.evidence.receipts, ...result.evidence.receipts] },
    {
      ...result.evidence,
      receipts: [
        {
          ...result.evidence.receipts[0],
          refunds: [{ ...result.evidence.receipts[0]?.refunds[0], amountInCents: 'broken' }],
        },
      ],
    },
  ])
    expect(NativeFullRefundEvidenceSchema.safeParse(value).success).toBe(false)
})

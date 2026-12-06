import { expect, test } from 'bun:test'
import { readRefundRequest } from '../src/lib/refund-request'

const claimId = '30000000-0000-4000-8000-000000000003'
const orderId = '40000000-0000-4000-8000-000000000004'

test('proposta Família: corpo do estorno é vazio ou só a conferência do crédito do curso', () => {
  expect(readRefundRequest('')).toEqual({ kind: 'plain' })
  expect(readRefundRequest('  ')).toEqual({ kind: 'plain' })
  const body = { courseCreditAcknowledgment: { claimId, orderId } }
  expect(readRefundRequest(JSON.stringify(body))).toEqual({ kind: 'acknowledged', body })
  for (const raw of [
    '{',
    'null',
    '{}',
    JSON.stringify({ ...body, actorId: 'quem-quiser' }),
    JSON.stringify({ courseCreditAcknowledgment: { claimId, orderId, amountInCents: '1' } }),
    JSON.stringify({ courseCreditAcknowledgment: { claimId: 'x', orderId } }),
  ])
    expect(readRefundRequest(raw)).toEqual({ kind: 'invalid' })
})

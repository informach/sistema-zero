/** Decisão 5: o estorno total no fluxo antigo (matrícula pela compra do lead), a conta pura. */
import { describe, expect, test } from 'bun:test'
import {
  paymentRefundPlan,
  type RefundableEntitlement,
} from '../../src/domain/entitlement/payment-refund'

const now = new Date('2027-02-10T00:00:00.000Z')
const DAY = 86_400_000
const row = (over: Partial<RefundableEntitlement>): RefundableEntitlement => ({
  id: crypto.randomUUID(),
  userId: 'user-1',
  status: 'active',
  sourceKind: 'payment',
  sourceId: 'pay-1',
  subscriptionId: null,
  expiresAt: null,
  ...over,
})
const sub = (expiresAt: Date | null, over: Partial<RefundableEntitlement> = {}) =>
  row({
    sourceKind: 'subscription',
    sourceId: 'sub-1',
    subscriptionId: 'sub-1',
    expiresAt,
    ...over,
  })
const feb = {
  startsAt: new Date('2027-02-01T00:00:00.000Z'),
  endsAt: new Date('2027-03-01T00:00:00.000Z'),
}

describe('estorno total no fluxo antigo', () => {
  test('pagamento desconhecido não mexe em nada', () => {
    const plan = paymentRefundPlan(
      [],
      { paymentId: 'pay-x', subscriptionId: null, period: null },
      now,
      7,
    )
    expect(plan).toMatchObject({ outcome: 'not_found', revoke: [], cutTo: [] })
  })

  test('ciclo sem período conferido: nada muda, conferência', () => {
    const plan = paymentRefundPlan(
      [sub(new Date(feb.endsAt.getTime() + 7 * DAY))],
      { paymentId: 'pay-2', subscriptionId: 'sub-1', period: null },
      now,
      7,
    )
    expect(plan.outcome).toBe('review')
    expect(plan.revoke).toEqual([])
    expect(plan.cutTo).toEqual([])
  })

  test('ciclo com outro pago depois dele: nada muda, conferência', () => {
    const plan = paymentRefundPlan(
      [sub(new Date('2027-04-08T00:00:00.000Z'))],
      { paymentId: 'pay-2', subscriptionId: 'sub-1', period: feb },
      now,
      7,
    )
    expect(plan.outcome).toBe('review')
    expect(plan.revoke).toEqual([])
  })

  test('matrícula de assinatura sem fim não é cortada às cegas', () => {
    const plan = paymentRefundPlan(
      [sub(null)],
      { paymentId: 'pay-2', subscriptionId: 'sub-1', period: feb },
      now,
      7,
    )
    expect(plan.outcome).toBe('review')
  })

  test('compra única: revoga as matrículas daquele pagamento e só elas', () => {
    const mine = row({})
    const bonus = row({ userId: 'user-1' })
    const other = row({ sourceId: 'pay-9' })
    const lapsed = row({ expiresAt: new Date(now.getTime() - DAY) })
    const plan = paymentRefundPlan(
      [mine, bonus, other, lapsed],
      { paymentId: 'pay-1', subscriptionId: null, period: null },
      now,
      7,
    )
    expect(plan.outcome).toBe('revoked')
    expect([...plan.revoke].sort()).toEqual([mine.id, bonus.id].sort())
    expect(plan.userIds).toEqual(['user-1'])
  })

  test('já revogada ou vencida: nada a fazer (repetir o estorno não muda nada)', () => {
    const plan = paymentRefundPlan(
      [row({ status: 'revoked' }), row({ status: 'expired' })],
      { paymentId: 'pay-1', subscriptionId: null, period: null },
      now,
      7,
    )
    expect(plan).toMatchObject({ outcome: 'unchanged', revoke: [], cutTo: [] })
  })

  test('último ciclo, já começado: revogada agora (o anterior terminou no começo dele)', () => {
    const current = sub(new Date(feb.endsAt.getTime() + 7 * DAY))
    const plan = paymentRefundPlan(
      [current],
      { paymentId: 'pay-2', subscriptionId: 'sub-1', period: feb },
      now,
      7,
    )
    expect(plan.outcome).toBe('revoked')
    expect(plan.revoke).toEqual([current.id])
  })

  test('último ciclo pago adiantado: o acesso volta a terminar no começo dele', () => {
    const current = sub(new Date(feb.endsAt.getTime() + 7 * DAY))
    const plan = paymentRefundPlan(
      [current],
      { paymentId: 'pay-2', subscriptionId: 'sub-1', period: feb },
      new Date('2027-01-25T00:00:00.000Z'),
      7,
    )
    expect(plan.outcome).toBe('cut')
    expect(plan.cutTo).toEqual([{ id: current.id, expiresAt: feb.startsAt }])
  })
})

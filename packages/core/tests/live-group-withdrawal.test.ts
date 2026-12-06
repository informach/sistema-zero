import { describe, expect, test } from 'bun:test'
import {
  LIVE_GROUP_WITHDRAWAL_DAYS,
  liveGroupCurrent,
  liveGroupWithdrawalDeadline,
  liveGroupWithdrawalIssue,
} from '../src/live'

const DIA = 24 * 60 * 60_000
const pago = Date.parse('2027-03-01T12:00:00.000Z')
const compra = {
  orderId: 'o',
  componentId: 'c',
  operationId: 'op',
  generation: 1,
  continuationEndsAt: '2027-06-01T00:00:00.000Z',
  exportEndsAt: '2027-09-01T00:00:00.000Z',
  confirmedAt: new Date(pago).toISOString(),
}
const grupo = { status: 'confirmed' as const, purchase: compra }
const longe = [{ startsAt: new Date(pago + 30 * DIA).toISOString() }]

describe('desistência da turma exclusiva (7 dias, antes do primeiro encontro)', () => {
  test('vale até 7 dias depois do pagamento', () => {
    expect(LIVE_GROUP_WITHDRAWAL_DAYS).toBe(7)
    expect(liveGroupWithdrawalDeadline(grupo, longe)).toBe(new Date(pago + 7 * DIA).toISOString())
    expect(liveGroupWithdrawalIssue(grupo, longe, pago + 7 * DIA - 1)).toBeNull()
    expect(liveGroupWithdrawalIssue(grupo, longe, pago + 7 * DIA)).toBe(
      'O prazo de 7 dias para desistir já passou: fale com o atendimento.',
    )
  })

  test('o primeiro encontro encerra o prazo antes dos 7 dias', () => {
    const perto = [{ startsAt: new Date(pago + 2 * DIA).toISOString() }]
    expect(liveGroupWithdrawalDeadline(grupo, perto)).toBe(perto[0]?.startsAt ?? null)
    expect(liveGroupWithdrawalIssue(grupo, perto, pago + 2 * DIA)).toBe(
      'A turma já começou: para desistir agora, fale com o atendimento.',
    )
  })

  test('só a compra confirmada desiste; a desistida não toma a turma', () => {
    expect(liveGroupWithdrawalIssue({ status: 'held', purchase: null }, longe, pago)).toBe(
      'Esta turma não tem compra confirmada para desistir.',
    )
    expect(liveGroupWithdrawalDeadline({ status: 'withdrawn', purchase: compra }, longe)).toBeNull()
    expect(
      liveGroupCurrent({ status: 'withdrawn', expiresAt: '2099-01-01T00:00:00.000Z' }, pago),
    ).toBe(false)
  })
})

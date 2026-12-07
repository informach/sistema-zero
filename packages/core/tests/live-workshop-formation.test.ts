import { describe, expect, test } from 'bun:test'
import {
  LIVE_FORMATION_DECISION_HOURS,
  LIVE_FORMATION_SETTLE_MS,
  liveCohortSaleIssue,
  liveCohortSaleOf,
  liveFormationDecision,
  liveFormationDecisionAt,
  liveFormationNotice,
  liveFormationSellable,
  liveFormationState,
} from '../src/live'

const first = '2026-12-20T17:00:00.000Z'
const decisionAt = liveFormationDecisionAt(first)
const before = Date.parse(decisionAt) - 1
const at = Date.parse(decisionAt)

describe('formação da turma oficial (técnica 08, seção 11)', () => {
  test('o prazo de decisão é 72 horas antes do primeiro encontro', () => {
    expect(LIVE_FORMATION_DECISION_HOURS).toBe(72)
    expect(decisionAt).toBe('2026-12-17T17:00:00.000Z')
  })

  test('com mínimo a turma nasce formando; sem mínimo, confirmada', () => {
    expect(liveFormationState({ minimumPaidSeats: 4, formation: null })).toBe('forming')
    expect(liveFormationState({ minimumPaidSeats: null, formation: null })).toBe('confirmed')
    expect(liveFormationState({ minimumPaidSeats: 4, formation: { state: 'canceled' } })).toBe(
      'canceled',
    )
  })

  test('confirma ao juntar o mínimo de pagos, ou pelo pagamento do grupo; cancela só no prazo', () => {
    const base = { state: 'forming' as const, minimumPaidSeats: 4, groupPaid: false, decisionAt }
    expect(liveFormationDecision({ ...base, paidSeats: 3, now: before })).toBe('wait')
    expect(liveFormationDecision({ ...base, paidSeats: 4, now: before })).toBe('confirm')
    // No prazo, ainda espera os pagamentos que estão chegando; depois da folga, cancela.
    expect(liveFormationDecision({ ...base, paidSeats: 3, now: at })).toBe('wait')
    expect(
      liveFormationDecision({ ...base, paidSeats: 3, now: at + LIVE_FORMATION_SETTLE_MS }),
    ).toBe('cancel')
    expect(liveFormationDecision({ ...base, paidSeats: 0, groupPaid: true, now: at })).toBe(
      'confirm',
    )
    expect(liveFormationDecision({ ...base, state: 'confirmed', paidSeats: 0, now: at })).toBe(
      'none',
    )
    expect(liveFormationDecision({ ...base, state: 'canceled', paidSeats: 9, now: at })).toBe(
      'none',
    )
  })

  test('depois do prazo só a turma confirmada vende; a cancelada nunca', () => {
    expect(liveFormationSellable({ state: 'forming', decisionAt, now: before })).toBe(true)
    expect(liveFormationSellable({ state: 'forming', decisionAt, now: at })).toBe(false)
    expect(liveFormationSellable({ state: 'confirmed', decisionAt, now: at })).toBe(true)
    expect(liveFormationSellable({ state: 'canceled', decisionAt, now: before })).toBe(false)
  })

  test('o mínimo entra na venda da turma, de 1 a 40, e some quando vazio', () => {
    expect(liveCohortSaleIssue({ occurrencePriceCents: 8990, minimumPaidSeats: 4 })).toBeNull()
    expect(liveCohortSaleIssue({ occurrencePriceCents: 8990, minimumPaidSeats: 0 })).toBe(
      'O mínimo de crianças pagas vai de 1 a 40.',
    )
    expect(liveCohortSaleIssue({ occurrencePriceCents: 8990, minimumPaidSeats: 41 })).not.toBeNull()
    expect(
      liveCohortSaleIssue({ occurrencePriceCents: 8990, minimumPaidSeats: 2.5 }),
    ).not.toBeNull()
    expect(liveCohortSaleIssue({ occurrencePriceCents: 8990, outra: 1 })).toBe(
      'Informe só o preço de cada encontro e o mínimo da turma.',
    )
    expect(liveCohortSaleOf({ occurrencePriceCents: 8990, minimumPaidSeats: 4 })).toEqual({
      occurrencePriceCents: 8990,
      minimumPaidSeats: 4,
    })
    expect(liveCohortSaleOf({ occurrencePriceCents: 8990, minimumPaidSeats: null })).toEqual({
      occurrencePriceCents: 8990,
    })
  })
})

describe('o aviso da vaga para a família', () => {
  const base = {
    minimumPaidSeats: 4,
    firstStartsAt: '2026-11-14T17:00:00.000Z',
    timeZone: 'America/Sao_Paulo',
  }
  test('formando: o mínimo, o prazo e a devolução; cancelada: a devolução; confirmada: nada', () => {
    expect(liveFormationNotice({ ...base, formation: null })).toBe(
      'A turma ainda está se formando. A turma acontece com pelo menos 4 crianças com o ingresso pago. Se não completar até 11 de novembro, às 14:00, ela é cancelada e o valor volta inteiro para quem pagou.',
    )
    expect(liveFormationNotice({ ...base, formation: { state: 'canceled' } })).toBe(
      'Esta turma foi cancelada por não juntar o mínimo de crianças. O valor volta inteiro para quem pagou.',
    )
    expect(liveFormationNotice({ ...base, formation: { state: 'confirmed' } })).toBeNull()
    expect(liveFormationNotice({ ...base, minimumPaidSeats: null })).toBeNull()
  })
})

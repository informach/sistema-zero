import { expect, test } from 'bun:test'
import {
  LIVE_TICKET_TERMS_VERSION,
  liveCohortSaleIssue,
  liveTicketPrice,
  liveTicketTermsText,
} from '../src/live'

test('preço por encontro: dentro dos limites, só o campo esperado', () => {
  expect(liveCohortSaleIssue({ occurrencePriceCents: 8990 })).toBeNull()
  expect(liveCohortSaleIssue({ occurrencePriceCents: 50 })).toContain('R$ 1,00')
  expect(liveCohortSaleIssue({ occurrencePriceCents: 89.9 })).not.toBeNull()
  expect(liveCohortSaleIssue({ occurrencePriceCents: 8990, extra: 1 })).not.toBeNull()
  expect(liveCohortSaleIssue(null)).not.toBeNull()
})

test('o ingresso soma os encontros, rateia por encontro e fixa 30 e 90 dias depois do último', () => {
  const price = liveTicketPrice(
    { occurrencePriceCents: 8990 },
    [
      {
        occurrenceId: 'a',
        startsAt: '2026-12-12T17:00:00.000Z',
        endsAt: '2026-12-12T18:00:00.000Z',
      },
      {
        occurrenceId: 'b',
        startsAt: '2026-12-19T17:00:00.000Z',
        endsAt: '2026-12-19T18:00:00.000Z',
      },
    ],
    '2026-12-05T12:00:00.000Z',
    'America/Sao_Paulo',
  )
  expect(price.totalCents).toBe(17980)
  expect(price.allocations).toEqual([
    { occurrenceId: 'a', netCents: 8990 },
    { occurrenceId: 'b', netCents: 8990 },
  ])
  expect(price.preparationStartsAt).toBe('2026-12-05T12:00:00.000Z')
  expect(Date.parse(price.continuationEndsAt)).toBeGreaterThan(
    Date.parse('2027-01-17T00:00:00.000Z'),
  )
  expect(Date.parse(price.exportEndsAt)).toBeGreaterThan(Date.parse(price.continuationEndsAt))
})

test('o texto do ingresso diz o que a plataforma entrega e a versão', () => {
  const text = liveTicketTermsText({ title: 'Jogos', occurrences: 2, occurrencePriceCents: 8990 })
  expect(text).toContain('2 encontro(s)')
  expect(text).toContain('R$')
  expect(text).toContain('não inclui vagas em oficinas')
  expect(text).toContain(LIVE_TICKET_TERMS_VERSION)
})

test('a turma com mínimo põe no texto quantas crianças, o prazo no fuso da turma e a devolução', () => {
  const base = { title: 'Jogos', occurrences: 2, occurrencePriceCents: 8990 }
  const text = liveTicketTermsText({
    ...base,
    formation: {
      minimumPaidSeats: 4,
      decisionAt: '2026-11-11T17:00:00.000Z',
      timeZone: 'America/Sao_Paulo',
    },
  })
  expect(text).toContain(
    'A turma acontece com pelo menos 4 crianças com o ingresso pago. Se não completar até 11 de novembro, às 14:00, ela é cancelada e o valor volta inteiro para quem pagou.',
  )
  expect(liveTicketTermsText(base)).not.toContain('pelo menos')
})

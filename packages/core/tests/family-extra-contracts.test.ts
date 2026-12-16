import { describe, expect, test } from 'bun:test'
import {
  FAMILY_EXTRA_REFUSAL_CODES,
  FamilyAccountExtraOrderRequestSchema,
  FamilyAccountExtraQuoteRequestSchema,
  FamilyAccountExtraQuoteViewSchema,
} from '../src/commerce/family-order'

/** Criança extra depois de assinar (Mesa da família, lote 6): os contratos Família ↔ funil. */
const id = (n: number) => `${String(n).repeat(8)}-aaaa-4aaa-8aaa-aaaaaaaaaaaa`
const terms = {
  version: 'termos-familia-2026-12',
  sha256: 'a'.repeat(64),
  documentUrl: 'https://sistemazero.example/termos/familia',
}
const component = {
  componentId: id(3),
  description: 'Criança extra',
  grossCents: 4990,
  discountCents: 0,
  netCents: 1663,
  endsAt: '2099-12-31T15:00:00.000Z',
  remainingDays: 10,
  referenceDays: 30,
  terms,
  guaranteeDays: 7,
  paymentMethods: ['card'],
}
const view = {
  plano: 'mensal',
  quoteId: id(1),
  checkoutContextId: id(2),
  expiresAt: '2099-12-04T15:00:00.000Z',
  base: { endsAt: '2099-12-31T15:00:00.000Z', extrasActive: 1, extrasAvailable: 2 },
  components: [component],
  totalCents: 1663,
  paymentMethods: ['card'],
  monthlyCents: 4990,
  joinsMonthly: true,
}

describe('criança extra depois de assinar: contratos', () => {
  test('a cotação pede de 1 a 3 crianças e nada mais', () => {
    expect(FamilyAccountExtraQuoteRequestSchema.safeParse({ extras: 3 }).success).toBe(true)
    for (const body of [{ extras: 0 }, { extras: 4 }, { extras: 1, familyId: id(9) }])
      expect(FamilyAccountExtraQuoteRequestSchema.safeParse(body).success).toBe(false)
  })

  test('a vista é estrita e exige valor positivo', () => {
    expect(FamilyAccountExtraQuoteViewSchema.safeParse(view).success).toBe(true)
    expect(FamilyAccountExtraQuoteViewSchema.safeParse({ ...view, familyId: id(9) }).success).toBe(
      false,
    )
    expect(
      FamilyAccountExtraQuoteViewSchema.safeParse({
        ...view,
        components: [{ ...component, netCents: 0 }],
      }).success,
    ).toBe(false)
    expect(FamilyAccountExtraQuoteViewSchema.safeParse({ ...view, components: [] }).success).toBe(
      false,
    )
  })

  test('o pedido não leva família, licença, e-mail nem crédito', () => {
    const order = {
      idempotencyKey: id(4),
      quoteId: id(1),
      checkoutContextId: id(2),
      acceptances: [{ componentId: id(3), termsVersion: terms.version, termsSha256: terms.sha256 }],
      payer: {
        name: 'Mariana Costa',
        document: '52998224725',
        phone: '11999998888',
        birth: '1988-05-20',
        address: {
          street: 'Rua das Flores',
          number: '10',
          neighborhood: 'Centro',
          zipcode: '01001000',
          city: 'São Paulo',
          state: 'SP',
        },
      },
      payment: { kind: 'pix' },
    }
    const parsed = FamilyAccountExtraOrderRequestSchema.safeParse(order)
    expect(parsed.error?.issues ?? []).toEqual([])
    for (const extra of [
      { familyId: id(9) },
      { licenseId: id(9) },
      { courseCredit: null },
      { payer: { ...order.payer, email: 'a@example.invalid' } },
    ])
      expect(FamilyAccountExtraOrderRequestSchema.safeParse({ ...order, ...extra }).success).toBe(
        false,
      )
  })

  test('os códigos da recusa são estáveis', () => {
    expect([...FAMILY_EXTRA_REFUSAL_CODES]).toEqual([
      'FAMILY_EXTRA_BILLING_ONLY',
      'FAMILY_EXTRA_LIMIT',
      'FAMILY_EXTRA_QUOTE_EXPIRED',
      'FAMILY_EXTRA_BASE_OVERDUE',
      'FAMILY_EXTRA_NEXT_CHARGE_TOO_CLOSE',
      'FAMILY_EXTRA_BASE_NOT_CURRENT',
    ])
  })
})

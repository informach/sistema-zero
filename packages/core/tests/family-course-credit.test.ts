import { describe, expect, test } from 'bun:test'
import {
  CourseCreditClaimViewSchema,
  CourseCreditReceiptSchema,
  CourseCreditReserveCommandSchema,
  CourseCreditSourcesRequestSchema,
  CourseCreditStartCommandSchema,
  courseCreditOwnerAuthorized,
  type FamilyCourseCreditInput,
  familyCourseCredit,
  familyCourseCreditCeilingCents,
} from '../src/family-commerce'

// Proposta Família, "Regra proposta do crédito": um curso avulso, primeira assinatura, pago e não
// estornado, de um dos dois adultos confirmados, no prazo original do curso, teto na base.
const ANA = '00000000-0000-4000-8000-0000000000a1'
const BIA = '00000000-0000-4000-8000-0000000000b2'
const OTHER = '00000000-0000-4000-8000-0000000000c3'
const input = (overrides: Partial<FamilyCourseCreditInput> = {}): FamilyCourseCreditInput => ({
  source: {
    paymentId: '00000000-0000-4000-8000-000000000001',
    standaloneCourse: true,
    ownerAccountId: ANA,
    paidCents: 19700,
    settled: true,
    refunded: false,
    accessEndsAt: '2027-06-01T03:00:00.000Z',
    alreadyUsed: false,
  },
  confirmedAdultIds: [ANA, BIA],
  buyerAccountId: ANA,
  ownerAuthorized: false,
  firstSubscription: true,
  baseNetCents: 29700,
  couponCents: 0,
  couponStackingAllowed: false,
  now: '2026-12-04T12:00:00.000Z',
  ...overrides,
})
const source = (overrides: Partial<FamilyCourseCreditInput['source']>) => ({
  ...input().source,
  ...overrides,
})

describe('crédito do curso avulso', () => {
  test('o exemplo da proposta: curso de R$ 197 e base de R$ 297, primeira mensalidade R$ 100', () => {
    const credit = familyCourseCredit(input())
    expect(credit).toEqual({ ok: true, creditCents: 19700, expiresAt: '2027-06-01T03:00:00.000Z' })
    if (credit.ok) expect(29700 - credit.creditCents).toBe(10000)
  })

  test('o teto é a base depois do cupom: pode zerar a base, nunca passa dela', () => {
    expect(familyCourseCredit(input({ baseNetCents: 15000 }))).toMatchObject({
      ok: true,
      creditCents: 15000,
    })
    expect(
      familyCourseCredit(input({ source: source({ paidCents: 400000 }), baseNetCents: 319000 })),
    ).toMatchObject({ ok: true, creditCents: 319000 })
    expect(familyCourseCredit(input({ baseNetCents: 0 }))).toEqual({
      ok: false,
      reason: 'nothing_to_credit',
    })
  })

  test('só na primeira assinatura, com pagamento liquidado, sem estorno e sem uso anterior', () => {
    const refused = (overrides: Partial<FamilyCourseCreditInput>) => {
      const credit = familyCourseCredit(input(overrides))
      return credit.ok ? null : credit.reason
    }
    expect(refused({ firstSubscription: false })).toBe('not_first_subscription')
    expect(refused({ source: source({ standaloneCourse: false }) })).toBe('not_eligible')
    expect(refused({ source: source({ settled: false }) })).toBe('not_settled')
    expect(refused({ source: source({ refunded: true }) })).toBe('refunded')
    expect(refused({ source: source({ alreadyUsed: true }) })).toBe('already_used')
  })

  test('cupom só acumula se a oferta autorizar; o crédito incide sobre a base restante', () => {
    expect(familyCourseCredit(input({ couponCents: 2970, baseNetCents: 26730 }))).toEqual({
      ok: false,
      reason: 'coupon_not_stackable',
    })
    expect(
      familyCourseCredit(
        input({
          couponCents: 2970,
          baseNetCents: 26730,
          couponStackingAllowed: true,
          source: source({ paidCents: 30000 }),
        }),
      ),
    ).toMatchObject({ ok: true, creditCents: 26730 })
  })

  test('dentro do prazo original do curso; curso vitalício não expira', () => {
    expect(familyCourseCredit(input({ now: '2027-06-01T03:00:00.000Z' }))).toEqual({
      ok: false,
      reason: 'expired',
    })
    expect(familyCourseCredit(input({ source: source({ accessEndsAt: null }) }))).toEqual({
      ok: true,
      creditCents: 19700,
      expiresAt: null,
    })
  })

  test('titular e quem contrata são adultos confirmados; o outro adulto precisa da autorização', () => {
    expect(familyCourseCredit(input({ source: source({ ownerAccountId: OTHER }) }))).toEqual({
      ok: false,
      reason: 'not_family_adult',
    })
    expect(familyCourseCredit(input({ buyerAccountId: OTHER }))).toEqual({
      ok: false,
      reason: 'not_family_adult',
    })
    expect(familyCourseCredit(input({ buyerAccountId: BIA }))).toEqual({
      ok: false,
      reason: 'owner_authorization_required',
    })
    expect(familyCourseCredit(input({ buyerAccountId: BIA, ownerAuthorized: true }))).toMatchObject(
      {
        ok: true,
      },
    )
  })

  test('valor ou data inválidos não inventam crédito', () => {
    expect(() => familyCourseCredit(input({ baseNetCents: -1 }))).toThrow(RangeError)
    expect(() => familyCourseCredit(input({ source: source({ paidCents: 1.5 }) }))).toThrow(
      RangeError,
    )
    expect(() => familyCourseCredit(input({ source: source({ accessEndsAt: 'x' }) }))).toThrow(
      RangeError,
    )
  })
})

describe('contrato funil ↔ Payments do crédito do curso', () => {
  const uuid = () => crypto.randomUUID()
  test('reserva estrita com valor positivo e alvo por chave e cobrança sem repetição', () => {
    const reserve = {
      operationId: uuid(),
      orderId: uuid(),
      familyId: uuid(),
      sourcePaymentId: uuid(),
      buyerAccountId: uuid(),
      amountCents: 19700,
    }
    expect(CourseCreditReserveCommandSchema.parse(reserve)).toEqual(reserve)
    expect(CourseCreditReserveCommandSchema.safeParse({ ...reserve, amountCents: 0 }).success).toBe(
      false,
    )
    expect(CourseCreditReserveCommandSchema.safeParse({ ...reserve, extra: 1 }).success).toBe(false)
    const chargeId = uuid()
    expect(
      CourseCreditStartCommandSchema.safeParse({
        targets: [
          { idempotencyKey: 'a', chargeId },
          { idempotencyKey: 'b', chargeId },
        ],
      }).success,
    ).toBe(false)
    expect(CourseCreditStartCommandSchema.safeParse({ targets: [] }).success).toBe(false)
    expect(
      CourseCreditSourcesRequestSchema.safeParse({
        accountIds: [uuid()],
        paymentIds: [chargeId, chargeId],
      }).success,
    ).toBe(false)
  })

  test('recibo: motivo da devolução só quando devolvido', () => {
    const claim = {
      id: uuid(),
      operationId: uuid(),
      orderId: uuid(),
      familyId: uuid(),
      sourcePaymentId: uuid(),
      ownerAccountId: uuid(),
      buyerAccountId: uuid(),
      amountCents: 19700,
      state: 'reserved' as const,
      releaseReason: null,
      createdAt: '2026-12-04T12:00:00.000Z',
      updatedAt: '2026-12-04T12:00:00.000Z',
    }
    expect(CourseCreditReceiptSchema.parse({ claim })).toEqual({ claim })
    expect(
      CourseCreditClaimViewSchema.safeParse({ ...claim, releaseReason: 'TARGETS_UNPAID' }).success,
    ).toBe(false)
    expect(
      CourseCreditClaimViewSchema.safeParse({
        ...claim,
        state: 'released',
        releaseReason: 'SOURCE_REFUNDED',
      }).success,
    ).toBe(true)
  })
})

describe('teto do crédito pela base (proposta Família)', () => {
  test('12 meses: o crédito pode zerar a base; mensal: a primeira cobrança fica no mínimo do cartão', () => {
    expect(familyCourseCreditCeilingCents({ netCents: 319_000, recurring: false })).toBe(319_000)
    expect(familyCourseCreditCeilingCents({ netCents: 29_700, recurring: true })).toBe(29_400)
    expect(familyCourseCreditCeilingCents({ netCents: 200, recurring: true })).toBe(0)
    // O exemplo da proposta: curso de R$ 197, primeira mensalidade de R$ 100.
    const ceiling = familyCourseCreditCeilingCents({ netCents: 29_700, recurring: true })
    expect(29_700 - Math.min(19_700, ceiling)).toBe(10_000)
    expect(() => familyCourseCreditCeilingCents({ netCents: -1, recurring: true })).toThrow(
      RangeError,
    )
  })
})

describe('autorização do titular para o outro adulto (proposta Família)', () => {
  const family = '00000000-0000-4000-8000-0000000000f1'
  const payment = '00000000-0000-4000-8000-0000000000a9'
  const owner = '00000000-0000-4000-8000-0000000000a1'
  const other = '00000000-0000-4000-8000-0000000000b1'
  const exact = {
    familyId: family,
    sourcePaymentId: payment,
    ownerAccountId: owner,
    granteeAccountId: other,
  }
  const base = { familyId: family, sourcePaymentId: payment, ownerAccountId: owner }

  test('o titular não precisa de autorização', () => {
    expect(
      courseCreditOwnerAuthorized({ ...base, buyerAccountId: owner, authorizations: [] }),
    ).toBe(true)
  })

  test('o outro adulto só com a autorização exata: família, curso, titular e adulto', () => {
    expect(
      courseCreditOwnerAuthorized({ ...base, buyerAccountId: other, authorizations: [] }),
    ).toBe(false)
    expect(
      courseCreditOwnerAuthorized({ ...base, buyerAccountId: other, authorizations: [exact] }),
    ).toBe(true)
    for (const wrong of [
      { ...exact, familyId: '00000000-0000-4000-8000-0000000000f2' },
      { ...exact, sourcePaymentId: '00000000-0000-4000-8000-0000000000a2' },
      { ...exact, ownerAccountId: other, granteeAccountId: owner },
      { ...exact, granteeAccountId: '00000000-0000-4000-8000-0000000000c1' },
    ])
      expect(
        courseCreditOwnerAuthorized({ ...base, buyerAccountId: other, authorizations: [wrong] }),
      ).toBe(false)
  })
})

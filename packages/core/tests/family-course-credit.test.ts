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
  familyCourseCreditCents,
  familyCourseCreditCoversFirstMonth,
  familyCourseCreditFitsBase,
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
  base: { netCents: 29700, recurring: true },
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
    expect(
      familyCourseCredit(input({ base: { netCents: 15000, recurring: false } })),
    ).toMatchObject({
      ok: true,
      creditCents: 15000,
    })
    expect(
      familyCourseCredit(
        input({
          source: source({ paidCents: 400000 }),
          base: { netCents: 319000, recurring: false },
        }),
      ),
    ).toMatchObject({ ok: true, creditCents: 319000 })
    expect(familyCourseCredit(input({ base: { netCents: 0, recurring: false } }))).toEqual({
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
    expect(
      familyCourseCredit(input({ couponCents: 2970, base: { netCents: 26730, recurring: true } })),
    ).toEqual({
      ok: false,
      reason: 'coupon_not_stackable',
    })
    expect(
      familyCourseCredit(
        input({
          couponCents: 2970,
          base: { netCents: 26730, recurring: true },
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
    expect(() => familyCourseCredit(input({ base: { netCents: -1, recurring: true } }))).toThrow(
      RangeError,
    )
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

describe('quanto o crédito abate da base (proposta Família)', () => {
  test('12 meses: o crédito pode zerar a base inteira', () => {
    const annual = { netCents: 319_000, recurring: false }
    expect(familyCourseCreditCents(400_000, annual)).toBe(319_000)
    expect(familyCourseCreditCents(19_700, annual)).toBe(19_700)
    expect(familyCourseCreditCoversFirstMonth(319_000, annual)).toBe(false)
  })

  test('mensal: zera a primeira mensalidade inteira, ou deixa ao menos o mínimo do cartão', () => {
    const monthly = { netCents: 29_700, recurring: true }
    // O exemplo da proposta: curso de R$ 197, primeira mensalidade de R$ 100.
    expect(familyCourseCreditCents(19_700, monthly)).toBe(19_700)
    // Curso que cobre a mensalidade: o primeiro mês sai sem cobrança (teto de R$ 297).
    expect(familyCourseCreditCents(29_700, monthly)).toBe(29_700)
    expect(familyCourseCreditCents(50_000, monthly)).toBe(29_700)
    expect(familyCourseCreditCoversFirstMonth(29_700, monthly)).toBe(true)
    // Quase a mensalidade: a primeira cobrança não fica abaixo de R$ 3, a sobra aparece.
    expect(familyCourseCreditCents(29_500, monthly)).toBe(29_400)
    expect(familyCourseCreditCents(29_401, monthly)).toBe(29_400)
    expect(familyCourseCreditCoversFirstMonth(29_400, monthly)).toBe(false)
    // Base menor que o mínimo: ou zera, ou não abate nada.
    expect(familyCourseCreditCents(200, { netCents: 200, recurring: true })).toBe(200)
    expect(familyCourseCreditCents(150, { netCents: 200, recurring: true })).toBe(0)
    expect(() => familyCourseCreditCents(-1, monthly)).toThrow(RangeError)
    expect(() => familyCourseCreditCents(100, { netCents: -1, recurring: true })).toThrow(
      RangeError,
    )
  })

  test('a mesma régua confere o valor que o pedido traz', () => {
    const monthly = { netCents: 29_700, recurring: true }
    for (const [credit, fits] of [
      [29_700, true],
      [29_400, true],
      [19_700, true],
      [29_500, false],
      [29_701, false],
      [0, false],
    ] as const)
      expect(familyCourseCreditFitsBase(credit, monthly)).toBe(fits)
    expect(familyCourseCreditFitsBase(29_500, { netCents: 29_700, recurring: false })).toBe(true)
  })

  test('a regra inteira devolve o valor pela mesma régua', () => {
    expect(familyCourseCredit(input({ source: source({ paidCents: 29_700 }) }))).toMatchObject({
      ok: true,
      creditCents: 29_700,
    })
    expect(familyCourseCredit(input({ source: source({ paidCents: 29_500 }) }))).toMatchObject({
      ok: true,
      creditCents: 29_400,
    })
    expect(
      familyCourseCredit(
        input({ source: source({ paidCents: 150 }), base: { netCents: 200, recurring: true } }),
      ),
    ).toEqual({ ok: false, reason: 'nothing_to_credit' })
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

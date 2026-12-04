import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { CourseCreditClaimView, FamilyQuoteCoverage } from '@sistemazero/core/family-commerce'
import {
  COURSE_CREDIT_REFUSALS,
  type CourseCreditFactsDeps,
  courseCreditOptions,
  grantCourseCreditAuthorization,
  ownCourseCreditAuthorizations,
  resolveOrderCourseCredit,
  revokeCourseCreditAuthorization,
} from '../../src/server/family-order/course-credit'
import {
  type CourseCreditAuthorizations,
  type CourseCreditPurchase,
  FamilyOrderValidationError,
  OrderDependencyUnavailableError,
} from '../../src/server/family-order/ports'
import {
  ANNUAL_LIBRARY,
  ANNUAL_PLAN,
  familyQuote,
  MONTHLY_PLAN,
  memoryCourseCreditAuthorizations,
} from '../fixtures/family-order'

const NOW = new Date('2026-12-04T12:00:00.000Z')
const BUYER = randomUUID()
const PARTNER = randomUUID()
const FAMILY = randomUUID()
const ORDER = randomUUID()
const NO_PLAN: FamilyQuoteCoverage = {
  asOf: NOW.toISOString(),
  activeFamilyPlan: null,
  admittedProfiles: 0,
  gameCoveredProfiles: 0,
  freeToolsCoveredProfiles: 0,
  libraries: [],
}

type Course = {
  paymentId: string
  owner: string
  paidCents: number
  settled?: boolean
  refunded?: boolean
  accessEndsAt?: string | null
  claimOrderId?: string | null
  /** O Payments não conhece o pagamento (ou diz outro titular). */
  source?: 'missing' | 'other-owner'
}

/** Fatos de cada dono, montados por cenário, com o que foi pedido a cada um. */
function facts(
  courses: Course[],
  options: {
    adults?: string[] | null
    hadBase?: boolean
    authorizations?: CourseCreditAuthorizations
  } = {},
) {
  const authorizations = options.authorizations ?? memoryCourseCreditAuthorizations()
  const asked = { purchases: [] as string[][], sources: [] as string[][], hadBase: 0 }
  const claim = (course: Course): CourseCreditClaimView | null =>
    course.claimOrderId
      ? {
          id: randomUUID(),
          operationId: randomUUID(),
          orderId: course.claimOrderId,
          familyId: FAMILY,
          sourcePaymentId: course.paymentId,
          ownerAccountId: course.owner,
          buyerAccountId: course.owner,
          amountCents: course.paidCents,
          state: 'reserved',
          releaseReason: null,
          createdAt: NOW.toISOString(),
          updatedAt: NOW.toISOString(),
        }
      : null
  const deps: CourseCreditFactsDeps = {
    family: {
      courseCreditAdults: async () =>
        options.adults === undefined ? [BUYER, PARTNER] : options.adults,
    },
    courseCredits: {
      purchases: async (accountIds) => {
        asked.purchases.push([...accountIds])
        return courses
          .filter((course) => accountIds.includes(course.owner))
          .map(
            (course): CourseCreditPurchase => ({
              paymentId: course.paymentId,
              accountId: course.owner,
              name: `Curso ${course.paymentId.slice(0, 4)}`,
              accessEndsAt: course.accessEndsAt ?? null,
            }),
          )
      },
      sources: async (accountIds, paymentIds) => {
        asked.sources.push([...paymentIds])
        return courses
          .filter((course) => paymentIds.includes(course.paymentId) && course.source !== 'missing')
          .map((course) => ({
            paymentId: course.paymentId,
            ownerAccountId: course.source === 'other-owner' ? (accountIds[1] ?? '') : course.owner,
            paidCents: course.paidCents,
            settled: course.settled ?? true,
            refunded: course.refunded ?? false,
            claim: claim(course),
          }))
      },
    },
    authorizations,
    familyHadBase: async () => {
      asked.hadBase++
      return options.hadBase ?? false
    },
    clock: () => NOW,
  }
  return { deps, asked, authorizations }
}

const annual = familyQuote([ANNUAL_PLAN])
const baseNet = annual.snapshot.lines[0]?.netCents ?? 0

async function failure(work: Promise<unknown>) {
  return work.then(
    () => null,
    (error: unknown) => error,
  )
}
function resolve(
  deps: CourseCreditFactsDeps,
  input: Partial<Parameters<typeof resolveOrderCourseCredit>[1]> = {},
) {
  return resolveOrderCourseCredit(deps, {
    accountId: BUYER,
    familyId: FAMILY,
    orderId: ORDER,
    quote: annual,
    coverage: NO_PLAN,
    sourcePaymentId: input.sourcePaymentId ?? randomUUID(),
    expectedCreditCents: 19_700,
    ...input,
  })
}
const message = async (work: Promise<unknown>) => {
  const error = await failure(work)
  expect(error).toBeInstanceOf(FamilyOrderValidationError)
  return (error as Error).message
}

describe('crédito do curso: o servidor confere o valor antes do pedido', () => {
  test('curso do comprador, pago e no prazo: abate o valor pago da base de 12 meses', async () => {
    const paymentId = randomUUID()
    const { deps, asked } = facts([{ paymentId, owner: BUYER, paidCents: 19_700 }])
    const base = annual.components[0]
    expect(await resolve(deps, { sourcePaymentId: paymentId })).toEqual({
      sourcePaymentId: paymentId,
      baseComponentId: base?.componentId ?? '',
      creditCents: 19_700,
    })
    // Os dois adultos da família são consultados; só o curso pedido vai ao Payments.
    expect(asked.purchases).toEqual([[BUYER, PARTNER]])
    expect(asked.sources).toEqual([[paymentId]])
  })

  test('o crédito nunca passa da base, e a tela precisa ter aceitado esse valor', async () => {
    const paymentId = randomUUID()
    const { deps } = facts([{ paymentId, owner: BUYER, paidCents: baseNet + 50_000 }])
    expect(
      (await resolve(deps, { sourcePaymentId: paymentId, expectedCreditCents: baseNet }))
        .creditCents,
    ).toBe(baseNet)
    expect(
      await message(resolve(deps, { sourcePaymentId: paymentId, expectedCreditCents: 19_700 })),
    ).toBe('O valor do crédito do curso mudou. Confira o novo valor antes de continuar.')
  })

  test.each([
    ['estornado', { refunded: true }, 'refunded'],
    ['ainda não confirmado', { settled: false }, 'not_settled'],
    ['com o prazo terminado', { accessEndsAt: '2026-12-01T00:00:00.000Z' }, 'expired'],
    ['já usado em outro pedido', { claimOrderId: randomUUID() }, 'already_used'],
    ['desconhecido do Payments', { source: 'missing' as const }, 'not_eligible'],
  ] as const)('curso %s é recusado com a frase da regra', async (_label, change, reason) => {
    const paymentId = randomUUID()
    const { deps } = facts([{ paymentId, owner: BUYER, paidCents: 19_700, ...change }])
    expect(await message(resolve(deps, { sourcePaymentId: paymentId }))).toBe(
      COURSE_CREDIT_REFUSALS[reason],
    )
  })

  test('a reserva do próprio pedido não conta como uso (retomada pela mesma chave)', async () => {
    const paymentId = randomUUID()
    const { deps } = facts([{ paymentId, owner: BUYER, paidCents: 19_700, claimOrderId: ORDER }])
    expect((await resolve(deps, { sourcePaymentId: paymentId })).creditCents).toBe(19_700)
  })

  test('curso de outra conta (fora da família) não aparece; curso do outro adulto pede autorização', async () => {
    const stranger = randomUUID()
    const own = randomUUID()
    const partner = randomUUID()
    const { deps } = facts([
      { paymentId: own, owner: stranger, paidCents: 19_700 },
      { paymentId: partner, owner: PARTNER, paidCents: 19_700 },
    ])
    expect(await message(resolve(deps, { sourcePaymentId: own }))).toBe(
      COURSE_CREDIT_REFUSALS.not_eligible,
    )
    expect(await message(resolve(deps, { sourcePaymentId: partner }))).toBe(
      COURSE_CREDIT_REFUSALS.owner_authorization_required,
    )
  })

  test('quem compra precisa ser adulto atual da família', async () => {
    for (const adults of [null, [PARTNER]]) {
      const paymentId = randomUUID()
      const { deps, asked } = facts([{ paymentId, owner: BUYER, paidCents: 19_700 }], { adults })
      expect(await message(resolve(deps, { sourcePaymentId: paymentId }))).toBe(
        COURSE_CREDIT_REFUSALS.not_family_adult,
      )
      expect(asked.purchases).toEqual([])
    }
  })

  test('só na primeira assinatura: plano vigente ou base já financiada em outro pedido recusam', async () => {
    const paymentId = randomUUID()
    const course = { paymentId, owner: BUYER, paidCents: 19_700 }
    const active: FamilyQuoteCoverage = {
      ...NO_PLAN,
      activeFamilyPlan: {
        includesGame: true,
        includesFreeTools: true,
        includesDigitalCatalog: true,
        base: null,
      },
    }
    expect(
      await message(
        resolve(facts([course]).deps, { sourcePaymentId: paymentId, coverage: active }),
      ),
    ).toBe(COURSE_CREDIT_REFUSALS.not_first_subscription)
    const history = facts([course], { hadBase: true })
    expect(await message(resolve(history.deps, { sourcePaymentId: paymentId }))).toBe(
      COURSE_CREDIT_REFUSALS.not_first_subscription,
    )
    expect(history.asked.hadBase).toBe(1)
  })

  test('mensal: o crédito zera a primeira mensalidade ou deixa ao menos o mínimo do cartão', async () => {
    const monthly = { ...MONTHLY_PLAN, cents: 29_700 }
    for (const [items, paid, credit] of [
      // O exemplo da proposta: curso de R$ 197, primeira mensalidade de R$ 100.
      [[monthly], 19_700, 19_700],
      // Curso que cobre a mensalidade inteira: o primeiro mês sai sem cobrança (teto de R$ 297).
      [[monthly], 29_700, 29_700],
      // Quase a mensalidade: a primeira cobrança fica em R$ 3 (a sobra aparece).
      [[monthly], 29_500, 29_400],
      // A biblioteca de 12 meses ao lado não recebe crédito.
      [[monthly, ANNUAL_LIBRARY], 50_000, 29_700],
    ] as const) {
      const paymentId = randomUUID()
      const quote = familyQuote(items)
      const { deps } = facts([{ paymentId, owner: BUYER, paidCents: paid }])
      expect(
        await resolve(deps, { sourcePaymentId: paymentId, quote, expectedCreditCents: credit }),
      ).toEqual({
        sourcePaymentId: paymentId,
        baseComponentId: quote.components[0]?.componentId ?? '',
        creditCents: credit,
      })
    }
  })

  test('biblioteca sozinha e renovação recusam antes de consultar qualquer dono', async () => {
    const paymentId = randomUUID()
    const { deps, asked } = facts([{ paymentId, owner: BUYER, paidCents: 19_700 }])
    const renewal = familyQuote([ANNUAL_PLAN])
    const base = renewal.components[0]
    if (!base) throw new Error('Base ausente.')
    const renewing = {
      ...renewal,
      components: [
        {
          ...base,
          renewsLicense: {
            licenseId: randomUUID(),
            licenseVersion: 1,
            startsAt: '2027-01-01T03:00:00.000Z',
            endsAt: '2028-01-01T03:00:00.000Z',
          },
        },
      ],
    }
    for (const [quote, text] of [
      [familyQuote([ANNUAL_LIBRARY]), 'O crédito do curso vale na assinatura familiar.'],
      [renewing, COURSE_CREDIT_REFUSALS.not_first_subscription],
    ] as const)
      expect(await message(resolve(deps, { sourcePaymentId: paymentId, quote }))).toBe(text)
    expect(asked.purchases).toEqual([])
  })

  test('titular divergente entre Members e Payments é indisponibilidade, nunca crédito', async () => {
    const paymentId = randomUUID()
    const { deps } = facts([{ paymentId, owner: BUYER, paidCents: 19_700, source: 'other-owner' }])
    expect(await failure(resolve(deps, { sourcePaymentId: paymentId }))).toBeInstanceOf(
      OrderDependencyUnavailableError,
    )
  })
})

describe('crédito do curso: as opções da tela', () => {
  test('cada curso da família com o valor que abate, o que sobra e a recusa', async () => {
    const own = randomUUID()
    const partner = randomUUID()
    const used = randomUUID()
    const { deps } = facts([
      { paymentId: own, owner: BUYER, paidCents: 19_700 },
      { paymentId: partner, owner: PARTNER, paidCents: 9_700 },
      { paymentId: used, owner: BUYER, paidCents: 6_700, claimOrderId: randomUUID() },
    ])
    const options = await courseCreditOptions(deps, {
      accountId: BUYER,
      familyId: FAMILY,
      coverage: NO_PLAN,
      base: { netCents: 10_000, recurring: false },
    })
    expect(
      options.map(({ paymentId, creditCents, unusedCents, refusal }) => ({
        paymentId,
        creditCents,
        unusedCents,
        reason: refusal?.reason ?? null,
      })),
    ).toEqual([
      { paymentId: own, creditCents: 10_000, unusedCents: 9_700, reason: null },
      {
        paymentId: partner,
        creditCents: null,
        unusedCents: null,
        reason: 'owner_authorization_required',
      },
      { paymentId: used, creditCents: null, unusedCents: null, reason: 'already_used' },
    ])
    expect(options[1]?.refusal?.message).toBe(COURSE_CREDIT_REFUSALS.owner_authorization_required)
  })

  test('na base mensal a opção diz se o primeiro mês sai sem cobrança e o que sobra', async () => {
    for (const [paid, credit, unused, covers] of [
      [50_000, 29_700, 20_300, true],
      [29_500, 29_400, 100, false],
      [19_700, 19_700, 0, false],
    ] as const) {
      const paymentId = randomUUID()
      const { deps } = facts([{ paymentId, owner: BUYER, paidCents: paid }])
      const [option] = await courseCreditOptions(deps, {
        accountId: BUYER,
        familyId: FAMILY,
        coverage: NO_PLAN,
        base: { netCents: 29_700, recurring: true },
      })
      expect(option).toMatchObject({
        creditCents: credit,
        unusedCents: unused,
        coversFirstMonth: covers,
        refusal: null,
      })
    }
    // Nos 12 meses o crédito pode zerar a base, mas não há "primeiro mês".
    const paymentId = randomUUID()
    const { deps } = facts([{ paymentId, owner: BUYER, paidCents: 400_000 }])
    const [annual] = await courseCreditOptions(deps, {
      accountId: BUYER,
      familyId: FAMILY,
      coverage: NO_PLAN,
      base: { netCents: 319_000, recurring: false },
    })
    expect(annual).toMatchObject({ creditCents: 319_000, coversFirstMonth: false })
  })

  test('sem curso, a lista vem vazia sem perguntar ao Payments', async () => {
    const { deps, asked } = facts([])
    expect(
      await courseCreditOptions(deps, {
        accountId: BUYER,
        familyId: FAMILY,
        coverage: NO_PLAN,
        base: { netCents: 10_000, recurring: false },
      }),
    ).toEqual([])
    expect(asked.sources).toEqual([])
    expect(asked.hadBase).toBe(0)
  })
})

describe('autorização do titular do curso (proposta Família)', () => {
  test('com a autorização viva o curso do outro adulto dá crédito; de outra família ou revogada, não', async () => {
    const paymentId = randomUUID()
    const { deps, authorizations } = facts([{ paymentId, owner: PARTNER, paidCents: 19_700 }])
    const grant = (familyId: string) =>
      authorizations.grant({
        familyId,
        sourcePaymentId: paymentId,
        ownerAccountId: PARTNER,
        granteeAccountId: BUYER,
        now: NOW,
      })
    await grant(randomUUID())
    expect(await message(resolve(deps, { sourcePaymentId: paymentId }))).toBe(
      COURSE_CREDIT_REFUSALS.owner_authorization_required,
    )
    await grant(FAMILY)
    expect(await resolve(deps, { sourcePaymentId: paymentId })).toMatchObject({
      creditCents: 19_700,
    })
    await authorizations.revoke({
      familyId: FAMILY,
      sourcePaymentId: paymentId,
      ownerAccountId: PARTNER,
      now: NOW,
    })
    expect(await message(resolve(deps, { sourcePaymentId: paymentId }))).toBe(
      COURSE_CREDIT_REFUSALS.owner_authorization_required,
    )
  })

  test('autorização viva não vale se o titular já não é adulto da família', async () => {
    const paymentId = randomUUID()
    const { deps, authorizations } = facts([{ paymentId, owner: PARTNER, paidCents: 19_700 }], {
      adults: [BUYER],
    })
    await authorizations.grant({
      familyId: FAMILY,
      sourcePaymentId: paymentId,
      ownerAccountId: PARTNER,
      granteeAccountId: BUYER,
      now: NOW,
    })
    // Fora da família, o curso nem aparece entre os dos adultos.
    expect(await message(resolve(deps, { sourcePaymentId: paymentId }))).toBe(
      COURSE_CREDIT_REFUSALS.not_eligible,
    )
  })

  test('o titular autoriza o outro adulto que contrata; repetir não grava outra', async () => {
    const paymentId = randomUUID()
    const { deps, authorizations } = facts([{ paymentId, owner: PARTNER, paidCents: 19_700 }])
    const input = {
      accountId: PARTNER,
      familyId: FAMILY,
      sourcePaymentId: paymentId,
      granteeAccountId: BUYER,
    }
    const first = await grantCourseCreditAuthorization({ ...deps, authorizations }, input)
    expect(first).toMatchObject({ created: true, authorization: { granteeAccountId: BUYER } })
    expect(await grantCourseCreditAuthorization({ ...deps, authorizations }, input)).toMatchObject({
      created: false,
    })
    expect(
      await ownCourseCreditAuthorizations({ ...deps, authorizations }, { accountId: PARTNER }),
    ).toEqual([
      {
        paymentId,
        name: `Curso ${paymentId.slice(0, 4)}`,
        accessEndsAt: null,
        authorizations: [
          { familyId: FAMILY, granteeAccountId: BUYER, grantedAt: NOW.toISOString() },
        ],
      },
    ])
    expect(
      await revokeCourseCreditAuthorization({ authorizations, clock: () => NOW }, input),
    ).toEqual({ revoked: true })
    expect(
      await revokeCourseCreditAuthorization({ authorizations, clock: () => NOW }, input),
    ).toEqual({ revoked: false })
  })

  test('recusa: a si mesmo, curso de outra conta, estornado, já em uso, ou quem não contrata', async () => {
    const own = randomUUID()
    const stranger = randomUUID()
    const refunded = randomUUID()
    const used = randomUUID()
    const courses: Course[] = [
      { paymentId: own, owner: PARTNER, paidCents: 19_700 },
      { paymentId: stranger, owner: randomUUID(), paidCents: 19_700 },
      { paymentId: refunded, owner: PARTNER, paidCents: 19_700, refunded: true },
      { paymentId: used, owner: PARTNER, paidCents: 19_700, claimOrderId: randomUUID() },
    ]
    const { deps, authorizations } = facts(courses)
    const grant = (input: Partial<Parameters<typeof grantCourseCreditAuthorization>[1]>) =>
      message(
        grantCourseCreditAuthorization(
          { ...deps, authorizations },
          {
            accountId: PARTNER,
            familyId: FAMILY,
            sourcePaymentId: own,
            granteeAccountId: BUYER,
            ...input,
          },
        ),
      )
    expect(await grant({ granteeAccountId: PARTNER })).toBe(
      'Quem é titular do curso já usa o crédito sem autorização.',
    )
    expect(await grant({ sourcePaymentId: stranger })).toBe(COURSE_CREDIT_REFUSALS.not_eligible)
    expect(await grant({ sourcePaymentId: refunded })).toBe(COURSE_CREDIT_REFUSALS.refunded)
    expect(await grant({ sourcePaymentId: used })).toBe(COURSE_CREDIT_REFUSALS.already_used)
    for (const adults of [null, [BUYER]]) {
      const other = facts(courses, { adults })
      expect(
        await message(
          grantCourseCreditAuthorization(
            { ...other.deps, authorizations: other.authorizations },
            { accountId: PARTNER, familyId: FAMILY, sourcePaymentId: own, granteeAccountId: BUYER },
          ),
        ),
      ).toBe('A autorização vale para o outro adulto da família que contrata a assinatura.')
    }
    expect(await authorizations.ofOwner(PARTNER)).toEqual([])
  })
})

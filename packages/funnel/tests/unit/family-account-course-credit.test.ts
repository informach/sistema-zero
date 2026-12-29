import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { FamilyAccountCourseCreditsViewSchema } from '@sistemazero/core/commerce/family-order'
import { createAccountCourseCredit } from '../../src/server/family-order/account-course-credit'
import {
  FamilyOrderConflictError,
  FamilyOrderValidationError,
  OrderDependencyUnavailableError,
} from '../../src/server/family-order/ports'
import { syntheticFamilyAccountAuthority } from '../fixtures/family-account-authority'

// Proposta Família, passo 7: "Se quem contrata for o outro adulto, o titular autoriza o uso do
// benefício." A família e o outro adulto vêm do Auth; o corpo só diz qual curso.

const owner = randomUUID()
const other = randomUUID()
const familyId = randomUUID()
const course = randomUUID()
const otherCourse = randomUUID()

type Deps = Parameters<typeof createAccountCourseCredit>[0]

function setup(
  options: {
    adults?: readonly string[] | null
    noFamily?: boolean
    authorizations?: readonly { familyId: string; granteeAccountId: string }[]
  } = {},
) {
  const asked: unknown[] = []
  const deps: Deps = {
    family: {
      async buyerFamily(accountId) {
        asked.push(['buyerFamily', accountId])
        if (options.noFamily) throw new FamilyOrderConflictError('Sem família ativa.')
        return { familyId, assertCurrent() {}, remainingMs: () => 2000 }
      },
      async courseCreditAdults(accountId, family) {
        asked.push(['adults', accountId, family])
        return options.adults === undefined ? [owner, other] : options.adults
      },
    },
    orders: {
      async courseCreditAuthorizations(input) {
        asked.push(['list', input])
        return {
          courses: [
            {
              paymentId: course,
              name: 'Transformando o vilão em aliado',
              accessEndsAt: null,
              authorizations: (options.authorizations ?? []).map((item) => ({
                ...item,
                grantedAt: '2026-12-01T12:00:00.000Z',
              })),
            },
            {
              paymentId: otherCourse,
              name: 'Cadê Todo Mundo',
              accessEndsAt: '2027-03-01T03:00:00.000Z',
              authorizations: [],
            },
          ],
        }
      },
      async authorizeCourseCredit(input) {
        asked.push(['authorize', input])
        return { created: true } as never
      },
      async revokeCourseCreditAuthorization(input) {
        asked.push(['revoke', input])
        return { revoked: true }
      },
    },
  }
  const service = createAccountCourseCredit(deps)
  return {
    credit: {
      async listForAccount(id: string) {
        return service.listForAccount(
          id,
          await syntheticFamilyAccountAuthority('course-credits', id),
        )
      },
      async authorizeForAccount(id: string, body: unknown) {
        return service.authorizeForAccount(
          id,
          body,
          await syntheticFamilyAccountAuthority('course-credit-authorize', id, body),
        )
      },
      async revokeForAccount(id: string, body: unknown) {
        return service.revokeForAccount(
          id,
          body,
          await syntheticFamilyAccountAuthority('course-credit-authorization-revoke', id, body),
        )
      },
    },
    asked,
  }
}

describe('crédito do curso pela conta do Família', () => {
  test('a lista marca só a autorização desta família para o outro adulto de agora', async () => {
    const { credit } = setup({
      authorizations: [
        { familyId, granteeAccountId: other },
        // De outra família (ou de um adulto que saiu): não vale aqui.
        { familyId: randomUUID(), granteeAccountId: other },
      ],
    })
    const view = await credit.listForAccount(owner)
    expect(FamilyAccountCourseCreditsViewSchema.parse(view)).toEqual(view)
    expect(view).toEqual({
      otherAdult: true,
      courses: [
        {
          sourcePaymentId: course,
          name: 'Transformando o vilão em aliado',
          accessEndsAt: null,
          authorized: true,
        },
        {
          sourcePaymentId: otherCourse,
          name: 'Cadê Todo Mundo',
          accessEndsAt: '2027-03-01T03:00:00.000Z',
          authorized: false,
        },
      ],
    })
  })

  test('sem família ativa ou sem o segundo adulto: os cursos aparecem, nada autorizado', async () => {
    const solo = await setup({
      noFamily: true,
      authorizations: [{ familyId, granteeAccountId: other }],
    }).credit.listForAccount(owner)
    expect(solo.otherAdult).toBe(false)
    expect(solo.courses.every((item) => !item.authorized)).toBe(true)
    const alone = await setup({ adults: [owner] }).credit.listForAccount(owner)
    expect(alone.otherAdult).toBe(false)
    // A conta fora da cobrança desta família (o Auth devolve null) também não autoriza nada.
    const outside = await setup({ adults: null }).credit.listForAccount(owner)
    expect(outside.otherAdult).toBe(false)
  })

  test('autorizar manda a família e o outro adulto do Auth, nunca do corpo', async () => {
    const { credit, asked } = setup()
    await credit.authorizeForAccount(owner, { sourcePaymentId: course })
    expect(asked).toContainEqual([
      'authorize',
      { accountId: owner, familyId, sourcePaymentId: course, granteeAccountId: other },
    ])
    await expect(
      credit.authorizeForAccount(owner, { sourcePaymentId: course, granteeAccountId: owner }),
    ).rejects.toThrow()
    await expect(credit.authorizeForAccount(owner, { sourcePaymentId: 'x' })).rejects.toThrow()
  })

  test('sem o segundo adulto confirmado, autorizar é recusado com a frase', async () => {
    await expect(
      setup({ adults: [owner] }).credit.authorizeForAccount(owner, { sourcePaymentId: course }),
    ).rejects.toBeInstanceOf(FamilyOrderValidationError)
    await expect(
      setup({ noFamily: true }).credit.authorizeForAccount(owner, { sourcePaymentId: course }),
    ).rejects.toBeInstanceOf(FamilyOrderConflictError)
  })

  test('retirar usa a família do Auth; Auth fora do ar é indisponibilidade, não lista vazia', async () => {
    const { credit, asked } = setup()
    await credit.revokeForAccount(owner, { sourcePaymentId: course })
    expect(asked).toContainEqual([
      'revoke',
      { accountId: owner, familyId, sourcePaymentId: course },
    ])
    const down = createAccountCourseCredit({
      family: {
        async buyerFamily() {
          throw new OrderDependencyUnavailableError('P1-02', 'fora')
        },
        async courseCreditAdults() {
          return null
        },
      },
      orders: {} as Deps['orders'],
    })
    await expect(
      down.listForAccount(owner, await syntheticFamilyAccountAuthority('course-credits', owner)),
    ).rejects.toBeInstanceOf(OrderDependencyUnavailableError)
  })
})

import {
  FamilyAccountCourseCreditRequestSchema,
  type FamilyAccountCourseCreditsView,
} from '@sistemazero/core/commerce/family-order'
import type { FamilyOrderService } from '../checkout-components'
import { type FamilyAuthority, FamilyOrderConflictError, FamilyOrderValidationError } from './ports'

type Orders = Pick<
  FamilyOrderService,
  'courseCreditAuthorizations' | 'authorizeCourseCredit' | 'revokeCourseCreditAuthorization'
>

/** A família da conta e o outro adulto, como o Auth vê AGORA (nunca vindos do navegador). */
type Household = Readonly<{ familyId: string; otherAdult: string | null }>

/**
 * Crédito do curso avulso pela CONTA da sessão do Família (proposta Família, passo 7: "Se quem
 * contrata for o outro adulto, o titular autoriza o uso do benefício"). O titular é a conta da
 * borda; a família e o outro adulto vêm do Auth (`buyerFamily` + `courseCreditAdults`, os mesmos
 * da regra do pedido); o corpo só diz qual curso. As regras de quem pode autorizar continuam em
 * `grantCourseCreditAuthorization` (curso do titular, não estornado, sem reserva, os dois adultos
 * atuais).
 */
export function createAccountCourseCredit(
  deps: Readonly<{
    family: Pick<FamilyAuthority, 'buyerFamily' | 'courseCreditAdults'>
    orders: Orders
  }>,
) {
  async function household(accountId: string): Promise<Household> {
    const authority = await deps.family.buyerFamily(accountId)
    authority.assertCurrent()
    const adults = await deps.family.courseCreditAdults(accountId, authority.familyId)
    if (!adults?.includes(accountId))
      throw new FamilyOrderConflictError('A conta não cuida da cobrança desta família.')
    const others = adults.filter((adult) => adult !== accountId)
    return {
      familyId: authority.familyId,
      otherAdult: others.length === 1 ? (others[0] ?? null) : null,
    }
  }

  /** Sem família ativa (ou sem cuidar da cobrança dela): os cursos aparecem, sem autorização. */
  async function householdOrNull(accountId: string): Promise<Household | null> {
    try {
      return await household(accountId)
    } catch (error) {
      if (error instanceof FamilyOrderConflictError) return null
      throw error
    }
  }

  async function view(accountId: string, home: Household | null) {
    const { courses } = await deps.orders.courseCreditAuthorizations({ accountId })
    return {
      otherAdult: Boolean(home?.otherAdult),
      courses: courses.slice(0, 50).map((course) => ({
        sourcePaymentId: course.paymentId,
        name: course.name,
        accessEndsAt: course.accessEndsAt,
        authorized: Boolean(
          home?.otherAdult &&
            course.authorizations.some(
              (item) =>
                item.familyId === home.familyId && item.granteeAccountId === home.otherAdult,
            ),
        ),
      })),
    } satisfies FamilyAccountCourseCreditsView
  }

  return {
    async listForAccount(accountId: string): Promise<FamilyAccountCourseCreditsView> {
      return view(accountId, await householdOrNull(accountId))
    },

    /** Autoriza o outro adulto da família; devolve a lista atualizada. */
    async authorizeForAccount(
      accountId: string,
      raw: unknown,
    ): Promise<FamilyAccountCourseCreditsView> {
      const { sourcePaymentId } = FamilyAccountCourseCreditRequestSchema.parse(raw)
      const home = await household(accountId)
      if (!home.otherAdult)
        throw new FamilyOrderValidationError(
          'A família ainda não tem o outro adulto confirmado para receber a autorização.',
        )
      await deps.orders.authorizeCourseCredit({
        accountId,
        familyId: home.familyId,
        sourcePaymentId,
        granteeAccountId: home.otherAdult,
      })
      return view(accountId, home)
    },

    /** Deixa de autorizar (pedido com o crédito já reservado segue com o aceite dado). */
    async revokeForAccount(
      accountId: string,
      raw: unknown,
    ): Promise<FamilyAccountCourseCreditsView> {
      const { sourcePaymentId } = FamilyAccountCourseCreditRequestSchema.parse(raw)
      const home = await household(accountId)
      await deps.orders.revokeCourseCreditAuthorization({
        accountId,
        familyId: home.familyId,
        sourcePaymentId,
      })
      return view(accountId, home)
    },
  }
}

export type AccountCourseCredit = ReturnType<typeof createAccountCourseCredit>

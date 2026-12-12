import 'server-only'
import {
  type FamilyAccountCourseCreditsView,
  FamilyAccountCourseCreditsViewSchema,
} from '@sistemazero/core/commerce/family-order'
import { createFamilyCourseCreditsRoutes } from './family-course-credits'
import { shell } from './shell-context'

const PATH = '/funnel/internal/family-account'

/** Crédito do curso para o outro adulto (Conta › Compras), com a sessão e o gateway do shell. */
export const familyCourseCredits = createFamilyCourseCreditsRoutes({
  getSession: shell.session.getSession,
  list: () => shell.gateway.gatewayFetch(`${PATH}/course-credits`, { method: 'POST', body: {} }),
  authorize: (ref) =>
    shell.gateway.gatewayFetch(`${PATH}/course-credit-authorize`, { method: 'POST', body: ref }),
  revoke: (ref) =>
    shell.gateway.gatewayFetch(`${PATH}/course-credit-authorization-revoke`, {
      method: 'POST',
      body: ref,
    }),
})

/**
 * Os cursos avulsos da conta da sessão, para a linha do crédito no cadeado (`/pacote`). Só leitura:
 * qualquer falha (Auth, funil, sessão de suporte) some com a linha, nunca com a página.
 */
export async function readOwnCourseCredits(): Promise<FamilyAccountCourseCreditsView | null> {
  // Leitura de Server Component: a variante que não gira o token nem grava cookie.
  const response = await shell.gateway
    .gatewayFetchReadonly(`${PATH}/course-credits`, { method: 'POST', body: {} })
    .catch(() => null)
  if (response?.status !== 200) return null
  const parsed = FamilyAccountCourseCreditsViewSchema.safeParse(response.body)
  return parsed.success ? parsed.data : null
}

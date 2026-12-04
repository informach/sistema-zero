import 'server-only'
import { createFamilyCourseCreditsRoutes } from './family-course-credits'
import { shell } from './shell'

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

import 'server-only'
import { createFamilyExtrasRoutes } from './family-extras'
import { shell } from './shell-context'

const PATH = '/funnel/internal/family-account'

/** Extras na mensalidade (Conta › Compras), compostas com a sessão e o gateway do shell. */
export const familyExtras = createFamilyExtrasRoutes({
  getSession: shell.session.getSession,
  list: () => shell.gateway.gatewayFetch(`${PATH}/recurring-riders`, { method: 'POST', body: {} }),
  leave: (ref) =>
    shell.gateway.gatewayFetch(`${PATH}/recurring-rider-leave`, { method: 'POST', body: ref }),
})

import 'server-only'
import { createFamilyExtraOrderRoutes, createFamilyExtrasRoutes } from './family-extras'
import { shell } from './shell-context'

const PATH = '/funnel/internal/family-account'

/** Extras na mensalidade (Conta › Compras), compostas com a sessão e o gateway do shell. */
export const familyExtras = createFamilyExtrasRoutes({
  getSession: shell.session.getSession,
  list: () => shell.gateway.gatewayFetch(`${PATH}/recurring-riders`, { method: 'POST', body: {} }),
  leave: (ref) =>
    shell.gateway.gatewayFetch(`${PATH}/recurring-rider-leave`, { method: 'POST', body: ref }),
})

/**
 * Incluir uma criança extra depois de assinar (Mesa da família, lote 6): cotação e pedido pela
 * porta da conta; o andamento é o `subscribe-status` da assinatura.
 */
export const familyExtraOrder = createFamilyExtraOrderRoutes({
  getSession: shell.session.getSession,
  quote: (body) =>
    shell.gateway.gatewayFetch(`${PATH}/extra-quote`, { method: 'POST', body, timeoutMs: 25_000 }),
  // Catalog, Members, Auth e Payments na mesma ida; o Gateway espera até 45 s.
  order: (body) =>
    shell.gateway.gatewayFetch(`${PATH}/extra-order`, {
      method: 'POST',
      body,
      timeoutMs: 50_000,
    }),
  status: (body) =>
    shell.gateway.gatewayFetch(`${PATH}/subscribe-status`, { method: 'POST', body }),
})

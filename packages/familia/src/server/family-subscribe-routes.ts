import 'server-only'
import { createFamilySubscribeRoutes } from './family-subscribe'
import { shell } from './shell'

const PATH = '/funnel/internal/family-account'

/**
 * Assinatura do pacote (`/conta/assinar`) e biblioteca avulsa (`/conta/biblioteca`) pela conta, com
 * a sessão e o gateway do shell.
 */
export const familySubscribe = createFamilySubscribeRoutes({
  getSession: shell.session.getSession,
  quote: (body) => shell.gateway.gatewayFetch(`${PATH}/subscribe-quote`, { method: 'POST', body }),
  // O pedido passa por Catalog, Members, Auth e Payments; o Gateway espera até 45 s.
  order: (body) =>
    shell.gateway.gatewayFetch(`${PATH}/subscribe-order`, {
      method: 'POST',
      body,
      timeoutMs: 50_000,
    }),
  status: (body) =>
    shell.gateway.gatewayFetch(`${PATH}/subscribe-status`, { method: 'POST', body }),
  libraryOffers: (body) =>
    shell.gateway.gatewayFetch(`${PATH}/library-offers`, { method: 'POST', body }),
  libraryQuote: (body) =>
    shell.gateway.gatewayFetch(`${PATH}/library-quote`, { method: 'POST', body }),
})

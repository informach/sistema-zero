import 'server-only'
import { createFamilySubscribeRoutes } from './family-subscribe'
import { shell } from './shell-context'

const PATH = '/funnel/internal/family-account'

/**
 * Assinatura do pacote (`/conta/assinar`), biblioteca avulsa (`/conta/biblioteca`) e ingresso da
 * oficina (`/conta/oficina`) pela conta, com a sessão e o gateway do shell.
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
  workshopQuote: (body) =>
    shell.gateway.gatewayFetch(`${PATH}/workshop-quote`, { method: 'POST', body }),
  // Como o pedido da assinatura: Members, Auth e Payments na mesma ida; o Gateway espera até 45 s.
  workshopOrder: (body) =>
    shell.gateway.gatewayFetch(`${PATH}/workshop-order`, {
      method: 'POST',
      body,
      timeoutMs: 50_000,
    }),
  workshopGroupQuote: (body) =>
    shell.gateway.gatewayFetch(`${PATH}/workshop-group-quote`, { method: 'POST', body }),
  workshopGroupOrder: (body) =>
    shell.gateway.gatewayFetch(`${PATH}/workshop-group-order`, {
      method: 'POST',
      body,
      timeoutMs: 50_000,
    }),
  // A desistência: Members e Payments na mesma ida; o Gateway espera até 45 s.
  workshopGroupWithdraw: (body) =>
    shell.gateway.gatewayFetch(`${PATH}/workshop-group-withdraw`, {
      method: 'POST',
      body,
      timeoutMs: 50_000,
    }),
})

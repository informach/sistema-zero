import 'server-only'
import { createFamilyRenewalRoutes } from './family-renewal'
import { shell } from './shell-context'

export const familyRenewal = createFamilyRenewalRoutes({
  getSession: shell.session.getSession,
  run: (action, body, signal) =>
    shell.gateway.gatewayFetch(`/funnel/internal/family-account/${action}`, {
      method: 'POST',
      body,
      signal,
      timeoutMs: 10000,
    }),
})

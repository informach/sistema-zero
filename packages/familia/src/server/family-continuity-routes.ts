import 'server-only'
import { createFamilyContinuityRoutes } from './family-continuity'
import { shell } from './shell-context'

export const familyContinuity = createFamilyContinuityRoutes({
  getSession: shell.session.getSession,
  gatewayFetch: shell.gateway.gatewayFetch,
})

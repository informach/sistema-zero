import 'server-only'
import { createFamilySubscribeSetupRoutes } from './family-subscribe-setup'
import { shell } from './shell-context'

export const familySubscribeSetup = createFamilySubscribeSetupRoutes({
  getSession: shell.session.getSession,
  gateway: shell.gateway.gatewayFetch,
})

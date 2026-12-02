import 'server-only'
import { shell } from './shell'
import { createChildHelpRoutes, createGuardianHelpRoutes } from './support-routing-route'

/** P1-14: ajuda da criança, relato protegido e leitura do responsável (rotas finas em app/api). */
export const childHelp = createChildHelpRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})
export const guardianHelp = createGuardianHelpRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})

import 'server-only'
import { createGuardianHelpRoutes } from '@sistemazero/member-shell/routes/support-routing'
import { shell } from './shell-context'

/** P1-14: os recados e pedidos de ajuda de cada filho, só leitura para o responsável. */
export const guardianHelp = createGuardianHelpRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})

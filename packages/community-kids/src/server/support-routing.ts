import 'server-only'
import { createChildHelpRoutes } from '@sistemazero/member-shell/routes/support-routing'
import { shell } from './shell-context'

/**
 * P1-14: ajuda da criança e relato protegido (rotas finas em app/api). A leitura do responsável
 * mora no Sistema Zero Família.
 */
export const childHelp = createChildHelpRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
})

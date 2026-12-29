import 'server-only'
import { createSupportChildViewRoutes } from '@sistemazero/member-shell/routes/support-child-view'
import { shell } from './shell-context'

/** Suporte na área da criança: a lista das crianças da conta e a entrada só para olhar. */
export const { supportChildren, supportChildView } = createSupportChildViewRoutes({
  session: shell.session,
  gateway: shell.gateway,
})

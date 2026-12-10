import 'server-only'
import { createSessionStepUpRoutes } from '@sistemazero/member-shell/routes/session-step-up'
import { shell } from './shell-context'

/** Confirmar a identidade do responsável antes das ações sensíveis da área dos pais (1.6). */
export const { sessionStepUp, sessionStepUpRequest } = createSessionStepUpRoutes({
  session: shell.session,
  gateway: shell.gateway,
})

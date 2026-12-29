import 'server-only'
import { createLogger } from '@sistemazero/core/logging'
import { replaceSessionLogin } from '@sistemazero/member-shell/routes/session-login'
import { publicAuthPost } from '@sistemazero/member-shell/server/gateway'
import { createAccountSignupRoute } from './account-signup'
import { shell } from './shell-context'

const logger = createLogger({ level: 'error' })

/** Criar a conta de adulto (`/criar-conta`), com o cadastro público e o login do Família. */
export const accountSignup = createAccountSignupRoute({
  getSession: shell.session.getSession,
  register: (body) => publicAuthPost('/auth/register', body),
  login: (email, password) => shell.gateway.loginRequest(email, password),
  logout: (refreshToken) => shell.gateway.logoutRequest(refreshToken),
  setSession: (tokens) => replaceSessionLogin(shell.session, shell.gateway, tokens),
  logError: (event) => logger.error(event, {}),
})

import { shell } from '@/server/shell-context'
import { createWelcomeRoute } from '@/server/welcome'

/** As boas-vindas do adulto: o nome do certificado, o apelido e o "para quem é" (`server/welcome.ts`). */
export const { POST } = createWelcomeRoute({
  getSession: shell.session.getSession,
  updateName: (name) => shell.gateway.gatewayFetch('/auth/me', { method: 'PATCH', body: name }),
  saveIdentity: (body) =>
    shell.gateway.gatewayFetch('/auth/me/public-identity', { method: 'PUT', body }),
})

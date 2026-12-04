import { InstantSchema } from '@sistemazero/core/contracts'
import {
  guardianSessionFromGatewayHeaders,
  SESSION_EXPIRATION_HEADER,
} from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import type { FamilyShowcaseService } from '../../../application/showcase/family-showcase.service'
import { AccessDeniedError } from '../../../domain/hub-errors'
import { assertInternalCaller, resolveActor } from '../auth'

/**
 * `GET /hub/showcase/family`: o Mural "Da minha família" do app Família. Só a sessão REGULAR
 * própria do adulto (o portador que o Gateway atestou); perfil, Kids, suporte e desktop são
 * recusados. Quem é da família vem do Auth a cada leitura.
 */
export function familyShowcaseRoutes(deps: {
  service: FamilyShowcaseService
  internalToken?: string
}) {
  return new Elysia()
    .onBeforeHandle(({ headers }) =>
      assertInternalCaller(headers['x-internal-token'], deps.internalToken),
    )
    .get('/hub/showcase/family', async ({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      const carrier = guardianSessionFromGatewayHeaders(headers)
      if (carrier?.carrier !== 'regular' || headers['x-auth-impersonation-mode'])
        throw new AccessDeniedError('Só os adultos da família veem esta aba.')
      const actor = resolveActor(headers)
      const expiry = InstantSchema.safeParse(headers[SESSION_EXPIRATION_HEADER])
      if (!expiry.success) throw new AccessDeniedError('Sessão regular inválida.')
      return deps.service.execute({
        userId: actor.userId,
        sessionId: carrier.sessionId,
        sessionExpiresAt: expiry.data,
      })
    })
}

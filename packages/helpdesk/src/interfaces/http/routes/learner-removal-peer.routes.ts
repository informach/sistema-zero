import { LearnerRemovalPeerRequestSchema } from '@sistemazero/core/account-removal/learner'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { LearnerRemovalPeerService } from '../../../application/account-removal/learner-removal-peer.service'
import { assertInternalCaller } from '../auth'

/** Só o trabalhador do Auth, S2S direto, com o token interno; nunca uma sessão de pessoa. */
export function learnerRemovalPeerRoutes(deps: {
  service: LearnerRemovalPeerService
  internalToken: string
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (headers.authorization || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Origem interna inválida.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .post('/helpdesk/internal/learner-removal/peer', ({ body }) => deps.service.purge(body), {
      body: LearnerRemovalPeerRequestSchema.unwrap(),
    })
}

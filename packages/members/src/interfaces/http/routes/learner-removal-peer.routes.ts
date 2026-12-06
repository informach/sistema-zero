import { LearnerRemovalPeerRequestSchema } from '@sistemazero/core/account-removal/learner'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { LearnerRemovalPeerService } from '../../../application/account-removal/learner-removal-peer.service'
import { assertInternalCaller } from '../auth'

/** Só o trabalhador do Auth, com o token interno; nunca uma sessão de pessoa. */
export function learnerRemovalPeerRoutes(deps: {
  service: LearnerRemovalPeerService
  internalToken: string | undefined
}) {
  return new Elysia({ prefix: '/members/internal/learner-removal' })
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.internalToken?.trim()) throw new UnauthorizedError('Exclusão indisponível.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      if (headers.authorization || Object.keys(headers).some((key) => key.startsWith('x-auth-')))
        throw new UnauthorizedError('Chamada interna sem sessão de pessoa.')
    })
    .post('/peer', ({ body }) => deps.service.purge(body), {
      body: LearnerRemovalPeerRequestSchema.unwrap(),
    })
}

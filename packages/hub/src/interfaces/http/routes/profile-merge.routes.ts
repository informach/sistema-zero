import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { ProfileMergeHubPeerService } from '../../../application/profile-merge/profile-merge-peer.service'
import { assertInternalCaller } from '../auth'

/**
 * Lote M do Sistema Zero Escola: o par Hub da junção do perfil da escola no da família. Só o
 * coordenador do Auth, S2S direto, com o token interno; nunca uma sessão de pessoa.
 */
export function profileMergeRoutes(deps: {
  service: ProfileMergeHubPeerService
  internalToken: string
}) {
  return new Elysia({ prefix: '/hub/internal/profile-merge' })
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (headers.authorization || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Origem interna inválida.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .post('/preview', ({ body }) => deps.service.preview(body))
    .post('/apply', ({ body }) => deps.service.apply(body))
    .post('/revert', ({ body }) => deps.service.revert(body))
}

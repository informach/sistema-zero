import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { ProfileMergePeerService } from '../../../application/profile-merge/profile-merge-peer.service'
import { assertInternalCaller } from '../auth'

/**
 * Lote M do Sistema Zero Escola: o par Members da junção do perfil da escola no da família. Só o
 * coordenador do Auth, S2S direto com o token interno; nunca uma sessão de pessoa. O serviço relê o
 * propósito no Auth antes de agir.
 */
export function profileMergeRoutes(deps: {
  service: ProfileMergePeerService
  internalToken: string | undefined
}) {
  return new Elysia({ prefix: '/members/internal/profile-merge' })
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.internalToken?.trim()) throw new UnauthorizedError('Junção indisponível.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      if (headers.authorization || Object.keys(headers).some((key) => key.startsWith('x-auth-')))
        throw new UnauthorizedError('Chamada interna sem sessão de pessoa.')
    })
    .post('/preview', ({ body }) => deps.service.preview(body))
    .post('/apply', ({ body }) => deps.service.apply(body))
    .post('/revert', ({ body }) => deps.service.revert(body))
}

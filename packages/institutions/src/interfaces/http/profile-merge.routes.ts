import { Elysia } from 'elysia'
import type { ProfileMergeInstitutionsPeerService } from '../../application/profile-merge/profile-merge-peer.service'
import { requireInternalConsumer } from './auth'

/**
 * Lote M do Sistema Zero Escola: o par do serviço das escolas na junção do perfil da escola no da
 * família. Só o coordenador do Auth, S2S direto: o token interno e o consumidor `auth`, nunca a
 * identidade de uma pessoa. O serviço relê o propósito no Auth antes de agir.
 */
export function profileMergeRoutes(deps: {
  service: ProfileMergeInstitutionsPeerService
  internalToken: string | undefined
}) {
  return new Elysia({ prefix: '/institutions/internal/profile-merge' })
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalConsumer(headers, 'auth', deps.internalToken)
    })
    .post('/preview', ({ body }) => deps.service.preview(body))
    .post('/apply', ({ body }) => deps.service.apply(body))
    .post('/revert', ({ body }) => deps.service.revert(body))
}

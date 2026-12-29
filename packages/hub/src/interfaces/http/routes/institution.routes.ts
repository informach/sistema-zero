import { ForbiddenError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { InstitutionWallService } from '../../../application/institution-walls/institution-wall.service'
import { HubInstitutionAuthorityUnavailableError } from '../../../domain/identity/hub-general-context'
import { assertInternalCaller } from '../auth'
import { InstitutionIdParams, InstitutionTargetParams } from '../dtos'

export interface InstitutionRoutesDeps {
  walls: InstitutionWallService
  /** Token interno do gateway (defesa em profundidade). */
  internalToken?: string
}

/** O consumidor HMAC que a borda re-injeta depois de autenticar o `institutions` (lote 17). */
const INSTITUTIONS_CONSUMER = 'institutions'

/**
 * O mural de cada instituição (Famílias e Escolas, lote 17):
 * - `PUT /hub/internal/institution-walls/:institutionId`: a sincronização. Só o consumidor HMAC
 *   `institutions` pela borda (que re-injeta o `x-consumer-id` autenticado e o `x-internal-token`),
 *   molde do `code-plan-payers` do members. O corpo é o estado inteiro (`parseInstitutionWallSyncInput`).
 * - `POST /hub/institution/:institutionId/{threads|comments}/:id/hide`: quem cuida do mural tira
 *   do ar (só esconder), pelo vínculo do token; fora disso, 403 `NOT_WALL_STAFF`.
 */
export function institutionRoutes(deps: InstitutionRoutesDeps) {
  return new Elysia()
    .onBeforeHandle(({ headers }) =>
      assertInternalCaller(headers['x-internal-token'], deps.internalToken),
    )
    .put(
      '/hub/internal/institution-walls/:institutionId',
      ({ headers, params, body }) => {
        if (headers['x-consumer-id'] !== INSTITUTIONS_CONSUMER)
          throw new ForbiddenError('Consumidor não permitido.')
        return deps.walls.sync(params.institutionId, body)
      },
      { params: InstitutionIdParams },
    )
    .post(
      '/hub/institution/:institutionId/threads/:id/hide',
      () => {
        throw new HubInstitutionAuthorityUnavailableError()
      },
      { params: InstitutionTargetParams },
    )
    .post(
      '/hub/institution/:institutionId/comments/:id/hide',
      () => {
        throw new HubInstitutionAuthorityUnavailableError()
      },
      { params: InstitutionTargetParams },
    )
}

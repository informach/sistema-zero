import { UnauthorizedError } from '@sistemazero/core/http'
import {
  TEAM_OPERATION_AUTHORITY_PATH,
  TeamOperationAuthorityRequestSchema,
} from '@sistemazero/core/team-operations/authority'
import { Elysia } from 'elysia'
import type { ReadTeamOperationAuthorityService } from '../../../application/internal/read-team-operation-authority.service'
import { requireInternalFactSource } from '../internal-auth'
export function teamOperationAuthorityRoutes(deps: {
  service: ReadTeamOperationAuthorityService
  internalToken: string | undefined
}) {
  return (
    new Elysia()
      // O `onRequest` vale para todo pedido do serviço (roda antes do roteamento): a trava só pode
      // agir no caminho desta rota. Sem isso, o `/readyz` do healthcheck recebia 401 e o deploy do
      // Auth na staging falhava (04/12/2026).
      .onRequest(({ request, set }) => {
        const path = new URL(request.url).pathname
        if (path !== TEAM_OPERATION_AUTHORITY_PATH && path !== `${TEAM_OPERATION_AUTHORITY_PATH}/`)
          return
        set.headers['cache-control'] = 'private, no-store'
        const headers = Object.fromEntries(request.headers)
        requireInternalFactSource(headers, deps.internalToken)
        if (
          headers['x-consumer-id'] !== 'helpdesk' ||
          headers.cookie ||
          new URL(request.url).search
        )
          throw new UnauthorizedError('Origem interna inválida.')
      })
      .post(TEAM_OPERATION_AUTHORITY_PATH, ({ body }) => deps.service.execute(body), {
        body: TeamOperationAuthorityRequestSchema.unwrap(),
      })
  )
}

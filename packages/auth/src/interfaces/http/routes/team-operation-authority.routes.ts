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
  return new Elysia()
    .onRequest(({ request, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      const headers = Object.fromEntries(request.headers)
      requireInternalFactSource(headers, deps.internalToken)
      if (headers['x-consumer-id'] !== 'helpdesk' || headers.cookie || new URL(request.url).search)
        throw new UnauthorizedError('Origem interna inválida.')
    })
    .post(TEAM_OPERATION_AUTHORITY_PATH, ({ body }) => deps.service.execute(body), {
      body: TeamOperationAuthorityRequestSchema.unwrap(),
    })
}

import { UnauthorizedError } from '@sistemazero/core/http'
import { SchoolLearningScopeRequestSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import type { ReadSchoolLearningScopeService } from '../../../application/internal/read-school-learning-scope.service'
import { requireInternalToken } from '../internal-auth'

export function schoolLearningScopeRoutes(deps: {
  service: Pick<ReadSchoolLearningScopeService, 'read'>
  internalToken: string | undefined
}) {
  return new Elysia()
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .post(
      '/auth/internal/school-learning-scope',
      ({ body, headers }) => {
        if (
          !deps.internalToken?.trim() ||
          Object.keys(headers).some((key) => key.startsWith('x-auth-'))
        )
          throw new UnauthorizedError('Origem interna inválida.')
        requireInternalToken(headers, deps.internalToken)
        return deps.service.read(body)
      },
      { body: SchoolLearningScopeRequestSchema },
    )
}

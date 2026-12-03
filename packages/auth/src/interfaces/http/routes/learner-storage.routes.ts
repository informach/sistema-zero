import { UnauthorizedError } from '@sistemazero/core/http'
import { LearnerStorageScopeRequestSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import type { ReadLearnerStorageService } from '../../../application/internal/read-learner-storage.service'
import { requireInternalToken } from '../internal-auth'

export function learnerStorageRoutes(deps: {
  service: ReadLearnerStorageService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (
        !deps.internalToken ||
        headers.authorization ||
        Object.keys(headers).some((name) => name.startsWith('x-auth-'))
      )
        throw new UnauthorizedError('Origem interna inválida.')
      requireInternalToken(headers, deps.internalToken)
    })
    .post('/auth/internal/learner-storage', ({ body }) => deps.service.execute(body), {
      body: LearnerStorageScopeRequestSchema.unwrap(),
    })
}

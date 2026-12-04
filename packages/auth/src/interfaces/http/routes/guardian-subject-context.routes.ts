import {
  GUARDIAN_SUBJECT_CONTEXT_PATH,
  GuardianSubjectContextRequestSchema,
} from '@sistemazero/core/guardian-subject-context'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { ReadGuardianSubjectContextService } from '../../../application/internal/read-guardian-subject-context.service'
import { requireInternalFactSource } from '../internal-auth'

export function guardianSubjectContextRoutes(deps: {
  service: ReadGuardianSubjectContextService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onRequest(({ request, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      const headers = Object.fromEntries(request.headers)
      requireInternalFactSource(headers, deps.internalToken)
      if (headers['x-consumer-id'] !== 'members' || headers.cookie || new URL(request.url).search)
        throw new UnauthorizedError('Consumidor ou origem interna inválidos.')
    })
    .post(GUARDIAN_SUBJECT_CONTEXT_PATH, ({ body }) => deps.service.execute(body), {
      body: GuardianSubjectContextRequestSchema.unwrap(),
    })
}

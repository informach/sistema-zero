import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { ParentLearnerDirectoryService } from '../../../application/guardians/parent-learner-directory.service'
import { resolveParentGatewaySession } from './parent-session'

/** Current own parent session; directory visibility never authorizes a financial or learner action. */
export function parentLearnerDirectoryRoutes(deps: {
  service: GuardianService
  directory: ParentLearnerDirectoryService
  internalToken: string | undefined
}) {
  const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
  return new Elysia({ name: 'parent-learner-directory' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/auth/parents/learners',
      async ({ headers, query }) => {
        const { actor } = await resolveParentGatewaySession(headers, deps)
        return deps.directory.list(actor, { limit: query.limit ?? 25, after: query.after ?? null })
      },
      {
        query: t.Object({
          limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100, multipleOf: 1 })),
          after: t.Optional(id),
        }),
      },
    )
    .get(
      '/auth/parents/learners/:id',
      async ({ headers, params }) => {
        const { actor } = await resolveParentGatewaySession(headers, deps)
        return deps.directory.read(actor, params.id)
      },
      { params: t.Object({ id }) },
    )
}

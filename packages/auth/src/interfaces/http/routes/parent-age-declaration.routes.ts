import { DeclareExistingProfileAgeCommandSchema } from '@sistemazero/core/assurance/parent-age-declaration'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { ParentAgeDeclarationService } from '../../../application/guardians/parent-age-declaration.service'
import { resolveParentGatewaySession } from './parent-session'

export function parentAgeDeclarationRoutes(deps: {
  service: GuardianService
  declarations: ParentAgeDeclarationService
  internalToken: string | undefined
}) {
  const params = t.Object({ id: t.String({ pattern: IDENTITY_UUID_PATTERN }) })
  return new Elysia()
    .get(
      '/auth/parents/profiles/:id/age-declaration',
      async ({ headers, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await resolveParentGatewaySession(headers, deps)
        return deps.declarations.review(actor, params.id)
      },
      { params },
    )
    .post(
      '/auth/parents/profiles/:id/age-declaration',
      async ({ headers, params, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await resolveParentGatewaySession(headers, deps)
        return deps.declarations.declare(actor, params.id, body)
      },
      { params, body: DeclareExistingProfileAgeCommandSchema.unwrap() },
    )
}

import { EditParentProfileDetailsCommandSchema } from '@sistemazero/core/family-identity'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { ParentProfileDetailsService } from '../../../application/guardians/parent-profile-details.service'
import { resolveParentGatewaySession } from './parent-session'

/** Preparada para integração; o registro público depende do corte de escritores e da UI. */
export function parentProfileDetailsRoutes(deps: {
  service: GuardianService
  details: ParentProfileDetailsService
  internalToken: string | undefined
}) {
  const params = t.Object({ id: t.String({ pattern: IDENTITY_UUID_PATTERN }) })
  return new Elysia()
    .get(
      '/auth/parents/profiles/:id/details',
      async ({ headers, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await resolveParentGatewaySession(headers, deps)
        return deps.details.read(actor, params.id)
      },
      { params },
    )
    .patch(
      '/auth/parents/profiles/:id/details',
      async ({ headers, params, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const { actor } = await resolveParentGatewaySession(headers, deps)
        return deps.details.edit(actor, params.id, body)
      },
      {
        params,
        body: EditParentProfileDetailsCommandSchema.unwrap(),
      },
    )
}

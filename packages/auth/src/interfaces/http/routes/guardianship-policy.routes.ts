import {
  CreateGuardianshipPolicyCommandSchema,
  GuardianshipPolicyFilterSchema,
  PublishGuardianshipPolicyCommandSchema,
  WithdrawGuardianshipPolicyCommandSchema,
} from '@sistemazero/core/guardianship'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { GuardianshipPolicyService } from '../../../application/guardians/guardianship-policy.service'
import { policyAdminActor } from '../policy-admin-actor'

export function guardianshipPolicyRoutes(deps: {
  service: GuardianshipPolicyService
  internalToken: string | undefined
}) {
  const params = z.strictObject({ policyId: IdentityUuidSchema })
  return new Elysia()
    .get(
      '/auth/admin/guardianship-policies',
      ({ headers, query, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.list(policyAdminActor(headers, deps.internalToken), query)
      },
      {
        query: GuardianshipPolicyFilterSchema.unwrap().extend({
          limit: z.coerce.number().int().min(1).max(100).default(25),
          after: IdentityUuidSchema.nullable().default(null),
        }),
      },
    )
    .post(
      '/auth/admin/guardianship-policies',
      async ({ headers, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const result = await deps.service.createDraft(
          policyAdminActor(headers, deps.internalToken),
          body,
        )
        set.status = 201
        return result
      },
      { body: CreateGuardianshipPolicyCommandSchema.unwrap() },
    )
    .get(
      '/auth/admin/guardianship-policies/:policyId',
      ({ headers, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.review(policyAdminActor(headers, deps.internalToken), params.policyId)
      },
      { params },
    )
    .post(
      '/auth/admin/guardianship-policies/:policyId/publish',
      ({ headers, body, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.publish(policyAdminActor(headers, deps.internalToken), {
          ...body,
          policyId: params.policyId,
        })
      },
      { params, body: PublishGuardianshipPolicyCommandSchema.unwrap().omit({ policyId: true }) },
    )
    .post(
      '/auth/admin/guardianship-policies/:policyId/withdraw',
      ({ headers, body, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.withdraw(policyAdminActor(headers, deps.internalToken), {
          ...body,
          policyId: params.policyId,
        })
      },
      { params, body: WithdrawGuardianshipPolicyCommandSchema.unwrap().omit({ policyId: true }) },
    )
}

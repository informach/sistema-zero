import {
  AgeQualificationSelectionSchema,
  AssurancePolicyFilterSchema,
  AssurancePurposeSchema,
  CreateAssurancePolicyCommandSchema,
  PublishAssurancePolicyCommandSchema,
  RecordAgeAssessmentCommandSchema,
  RevokeAgeAssessmentCommandSchema,
  WithdrawAssurancePolicyCommandSchema,
} from '@sistemazero/core/assurance'
import { UnauthorizedError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN, IdentityUuidSchema } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import { z } from 'zod'
import type { AssuranceService } from '../../../application/assurance/assurance.service'
import { requireInternalToken } from '../internal-auth'
import { policyAdminActor } from '../policy-admin-actor'

/** Admin operations are distinct from the private, minimal qualification reader. */
export function assuranceAdminRoutes(deps: {
  service: AssuranceService
  internalToken: string | undefined
}) {
  const params = t.Object({ policyId: t.String({ pattern: IDENTITY_UUID_PATTERN }) })
  const query = AssurancePolicyFilterSchema.unwrap().extend({
    limit: z.coerce.number().int().min(1).max(100).default(25),
    after: IdentityUuidSchema.nullable().default(null),
  })
  return new Elysia()
    .get(
      '/auth/admin/age-assessments/review',
      ({ headers, query, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.reviewSubject(policyAdminActor(headers, deps.internalToken), {
          purpose: query.purpose,
          subject:
            query.subjectKind === 'profile'
              ? { kind: 'profile', profileId: query.subjectId }
              : { kind: 'account', accountId: query.subjectId },
        })
      },
      {
        query: z.strictObject({
          subjectKind: z.enum(['profile', 'account']),
          subjectId: IdentityUuidSchema,
          purpose: AssurancePurposeSchema,
        }),
      },
    )
    .get(
      '/auth/admin/assurance-policies',
      ({ headers, query, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.listPolicies(policyAdminActor(headers, deps.internalToken), query)
      },
      { query },
    )
    .post(
      '/auth/admin/assurance-policies',
      async ({ headers, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const result = await deps.service.createDraft(
          policyAdminActor(headers, deps.internalToken),
          body,
        )
        set.status = 201
        return result
      },
      { body: CreateAssurancePolicyCommandSchema.unwrap() },
    )
    .get(
      '/auth/admin/assurance-policies/:policyId',
      ({ headers, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.reviewPolicy(
          policyAdminActor(headers, deps.internalToken),
          params.policyId,
        )
      },
      { params },
    )
    .post(
      '/auth/admin/assurance-policies/:policyId/publish',
      ({ headers, body, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.publish(policyAdminActor(headers, deps.internalToken), {
          ...body,
          policyId: params.policyId,
        })
      },
      { params, body: PublishAssurancePolicyCommandSchema.unwrap().omit({ policyId: true }) },
    )
    .post(
      '/auth/admin/assurance-policies/:policyId/withdraw',
      ({ headers, body, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.withdraw(policyAdminActor(headers, deps.internalToken), {
          ...body,
          policyId: params.policyId,
        })
      },
      { params, body: WithdrawAssurancePolicyCommandSchema.unwrap().omit({ policyId: true }) },
    )
    .post(
      '/auth/admin/age-assessments',
      async ({ headers, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const result = await deps.service.recordReviewed(
          policyAdminActor(headers, deps.internalToken),
          body,
        )
        set.status = 201
        return result
      },
      { body: RecordAgeAssessmentCommandSchema.unwrap() },
    )
    .post(
      '/auth/admin/age-assessments/:assessmentId/revoke',
      ({ headers, body, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.revoke(policyAdminActor(headers, deps.internalToken), {
          ...body,
          assessmentId: params.assessmentId,
        })
      },
      {
        params: t.Object({ assessmentId: t.String({ pattern: IDENTITY_UUID_PATTERN }) }),
        body: RevokeAgeAssessmentCommandSchema.unwrap().omit({ assessmentId: true }),
      },
    )
}

export function ageQualificationRoutes(deps: {
  service: AssuranceService
  internalToken: string | undefined
}) {
  return new Elysia().post(
    '/auth/internal/age-qualification',
    ({ body, headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (
        !deps.internalToken ||
        headers.authorization ||
        Object.keys(headers).some((key) => key.startsWith('x-auth-'))
      )
        throw new UnauthorizedError('Origem interna inválida.')
      requireInternalToken(headers, deps.internalToken)
      return deps.service.qualify(body)
    },
    { body: AgeQualificationSelectionSchema.unwrap() },
  )
}

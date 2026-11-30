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
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN, IdentityUuidSchema } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import { z } from 'zod'
import type { AssuranceService } from '../../../application/assurance/assurance.service'
import { resolveGatewayActor } from '../auth'
import { requireInternalToken } from '../internal-auth'

function operator(headers: Record<string, string | undefined>, internalToken: string | undefined) {
  if (!internalToken) throw new UnauthorizedError('Origem interna inválida.')
  requireInternalToken(headers, internalToken)
  const actor = resolveGatewayActor(headers)
  if (actor?.status !== 'active') throw new UnauthorizedError('Sessão inválida.')
  if (
    !['admin', 'superadmin'].includes(actor.role) ||
    Object.keys(headers).some(
      (key) =>
        ['x-auth-account-id', 'x-auth-impersonator-id', 'x-auth-desktop-device-id'].includes(key) ||
        key.startsWith('x-auth-kids-'),
    )
  )
    throw new ForbiddenError('Use sua conta de gestão no painel administrativo.')
  const id = IdentityUuidSchema.safeParse(actor.id)
  if (!id.success) throw new UnauthorizedError('Sessão inválida.')
  return id.data
}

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
        return deps.service.reviewSubject(operator(headers, deps.internalToken), {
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
        return deps.service.listPolicies(operator(headers, deps.internalToken), query)
      },
      { query },
    )
    .post(
      '/auth/admin/assurance-policies',
      async ({ headers, body, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const result = await deps.service.createDraft(operator(headers, deps.internalToken), body)
        set.status = 201
        return result
      },
      { body: CreateAssurancePolicyCommandSchema.unwrap() },
    )
    .get(
      '/auth/admin/assurance-policies/:policyId',
      ({ headers, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.reviewPolicy(operator(headers, deps.internalToken), params.policyId)
      },
      { params },
    )
    .post(
      '/auth/admin/assurance-policies/:policyId/publish',
      ({ headers, body, params, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.publish(operator(headers, deps.internalToken), {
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
        return deps.service.withdraw(operator(headers, deps.internalToken), {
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
          operator(headers, deps.internalToken),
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
        return deps.service.revoke(operator(headers, deps.internalToken), {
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

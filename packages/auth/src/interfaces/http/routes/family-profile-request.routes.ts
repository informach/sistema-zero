import {
  FamilyProfileRequestListQuerySchema,
  FamilyProfileRequestReferenceSchema,
} from '@sistemazero/core/profile-admission/requests'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { FamilyProfileRequestService } from '../../../application/profiles/family-profile-request.service'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import { resolveParentGatewaySession } from './parent-session'

export function familyProfileRequestRoutes(deps: {
  guardians: GuardianService
  requests?: FamilyProfileRequestService
  internalToken: string | undefined
}) {
  const context = async (headers: Record<string, string | undefined>) => {
    const { actor } = await resolveParentGatewaySession(headers, {
      service: deps.guardians,
      internalToken: deps.internalToken,
    })
    if (!deps.requests) throw new FamilyAuthorityUnavailableError()
    return { actor, requests: deps.requests }
  }
  const params = FamilyProfileRequestReferenceSchema.unwrap()
  return new Elysia({ prefix: '/auth/parents/profile-requests' })
    .onTransform(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '',
      async ({ headers, query }) => {
        const { actor, requests } = await context(headers)
        return requests.list(actor, query)
      },
      { query: FamilyProfileRequestListQuerySchema.unwrap() },
    )
    .get(
      '/:kind/:requestId',
      async ({ headers, params }) => {
        const { actor, requests } = await context(headers)
        return requests.read(actor, params)
      },
      { params },
    )
    .post(
      '/:kind/:requestId/close-if-uncommitted',
      async ({ headers, params }) => {
        const { actor, requests } = await context(headers)
        return requests.closeIfUncommitted(actor, params)
      },
      { params, body: z.strictObject({}) },
    )
    .post(
      '/:kind/:requestId/acknowledgement',
      async ({ headers, params }) => {
        const { actor, requests } = await context(headers)
        return requests.acknowledge(actor, params)
      },
      { params, body: z.strictObject({}) },
    )
}

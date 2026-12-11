import {
  GuardianGovernanceReceiptSchema,
  GuardianGovernanceViewSchema,
  LeaveGuardianshipSchema,
  RequestGuardianRemovalSchema,
  RespondGuardianRemovalSchema,
  WithdrawGuardianRemovalSchema,
} from '@sistemazero/core/family-identity/guardian-governance'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { GuardianGovernanceService } from '../../../application/guardians/guardian-governance.service'
import { resolveParentGatewaySession } from './parent-session'

/** As duas assinaturas são sessões próprias distintas; nunca declarações recebidas no corpo. */
export function guardianGovernanceRoutes(deps: {
  guardians: GuardianService
  governance: GuardianGovernanceService
  internalToken: string | undefined
}) {
  const parent = (headers: Record<string, string | undefined>) =>
    resolveParentGatewaySession(headers, {
      service: deps.guardians,
      internalToken: deps.internalToken,
    })
  const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
  return new Elysia({ name: 'guardian-governance' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/auth/profiles/:id/guardian-governance',
      async ({ headers, params, query }) => {
        const { actor } = await parent(headers)
        return deps.governance.view(actor, { profileId: params.id, ...query })
      },
      {
        params: t.Object({ id }),
        query: t.Object({
          after: t.Optional(id),
          limit: t.Optional(t.Numeric({ minimum: 1, maximum: 25, multipleOf: 1 })),
        }),
        response: { 200: GuardianGovernanceViewSchema },
      },
    )
    .post(
      '/auth/profiles/:id/guardian-removals',
      async ({ headers, params, body, set }) => {
        const { actor, recentAuthentication } = await parent(headers)
        const receipt = await deps.governance.request(
          actor,
          { ...body, profileId: params.id },
          recentAuthentication,
        )
        set.status = 201
        return receipt
      },
      {
        params: t.Object({ id }),
        body: RequestGuardianRemovalSchema.omit({ profileId: true }),
        response: { 201: GuardianGovernanceReceiptSchema },
      },
    )
    .post(
      '/auth/guardian-removals/:changeId/respond',
      async ({ headers, params, body }) => {
        const { actor, recentAuthentication } = await parent(headers)
        return deps.governance.respond(
          actor,
          { ...body, changeId: params.changeId },
          recentAuthentication,
        )
      },
      {
        params: t.Object({ changeId: id }),
        body: RespondGuardianRemovalSchema.omit({ changeId: true }),
        response: { 200: GuardianGovernanceReceiptSchema },
      },
    )
    .post(
      '/auth/guardian-removals/:changeId/withdraw',
      async ({ headers, params, body }) => {
        const { actor, recentAuthentication } = await parent(headers)
        return deps.governance.withdraw(
          actor,
          { ...body, changeId: params.changeId },
          recentAuthentication,
        )
      },
      {
        params: t.Object({ changeId: id }),
        body: WithdrawGuardianRemovalSchema.omit({ changeId: true }),
        response: { 200: GuardianGovernanceReceiptSchema },
      },
    )
    .post(
      '/auth/profiles/:id/guardianship/leave',
      async ({ headers, params, body }) => {
        const { actor, recentAuthentication } = await parent(headers)
        return deps.governance.leave(actor, { ...body, profileId: params.id }, recentAuthentication)
      },
      {
        params: t.Object({ id }),
        body: LeaveGuardianshipSchema.omit({ profileId: true }),
        response: { 200: GuardianGovernanceReceiptSchema },
      },
    )
}

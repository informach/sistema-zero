import { InstantSchema } from '@sistemazero/core/contracts'
import { GuardianGovernanceReceiptSchema } from '@sistemazero/core/family-identity/guardian-governance'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { GuardianGovernanceService } from '../../../application/guardians/guardian-governance.service'
import {
  FamilyAuthorityUnavailableError,
  GuardianAgreementRequiredError,
} from '../../../domain/family/family.errors'
import { ParentReauthenticationRequiredError } from '../../../domain/study-access/errors'
import { resolveGatewayGuardianSession } from '../auth'
import { resolveParentGatewaySession } from './parent-session'

const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
const familyView = t.Object({
  id,
  version: t.Integer({ minimum: 1, maximum: 2_147_483_647 }),
  state: t.Union([t.Literal('active'), t.Literal('recovery_pending'), t.Literal('closed')]),
  principalUserId: t.Union([id, t.Null()]),
  createdAt: t.String({ format: 'date-time' }),
  updatedAt: t.String({ format: 'date-time' }),
})

/** Conta, sessão e permissões são resolvidas pelo Auth; o body só seleciona a operação. */
export function guardiansRoutes(deps: {
  service: GuardianService
  governance?: GuardianGovernanceService
  internalToken: string | undefined
}) {
  const parentSession = (headers: Record<string, string | undefined>) =>
    resolveParentGatewaySession(headers, deps)
  return (
    new Elysia()
      .post(
        '/auth/families/initial',
        async ({ headers, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const expiration = InstantSchema.safeParse(headers[SESSION_EXPIRATION_HEADER])
          if (!expiration.success) throw new UnauthorizedError('Entre novamente na sua conta.')
          const { actor } = await parentSession(headers)
          if (resolveGatewayGuardianSession(headers)?.carrier !== 'regular')
            throw new ForbiddenError('Use a sessão regular própria do Família.')
          const result = await deps.service.prepareInitialFamily(
            actor,
            body.requestId,
            expiration.data,
          )
          set.status = result.outcome === 'created' ? 201 : 200
          return result
        },
        {
          body: t.Object({ requestId: id }),
          response: {
            200: t.Object({ requestId: id, outcome: t.Literal('existing'), family: familyView }),
            201: t.Object({ requestId: id, outcome: t.Literal('created'), family: familyView }),
          },
        },
      )
      .get(
        '/auth/families',
        async ({ headers, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const { actor } = await parentSession(headers)
          const page = await deps.service.listFamilies(actor, {
            limit: query.limit ?? 25,
            after: query.after ?? null,
          })
          return { families: [...page.families], nextCursor: page.nextCursor }
        },
        {
          query: t.Object({
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100, multipleOf: 1 })),
            after: t.Optional(id),
          }),
          response: {
            200: t.Object({
              families: t.Array(familyView, { maxItems: 100 }),
              nextCursor: t.Union([id, t.Null()]),
            }),
          },
        },
      )
      .get(
        '/auth/parents/guarded-profiles',
        async ({ headers, query, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const { actor } = await parentSession(headers)
          return deps.service.listGuardedProfiles(actor, {
            limit: query.limit ?? 25,
            after: query.after ?? null,
          })
        },
        {
          query: t.Object({
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100, multipleOf: 1 })),
            after: t.Optional(id),
          }),
        },
      )
      .post(
        '/auth/families',
        async ({ headers, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const { actor } = await parentSession(headers)
          const result = await deps.service.createFamily(actor, body.requestId)
          set.status = 201
          return result
        },
        { body: t.Object({ requestId: id }), response: { 201: t.Object({ family: familyView }) } },
      )
      .delete(
        '/auth/profiles/:id/guardians/:guardianUserId',
        async ({ headers, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const { recentAuthentication } = await parentSession(headers)
          if (!recentAuthentication) throw new ParentReauthenticationRequiredError()
          throw new GuardianAgreementRequiredError()
        },
        {
          params: t.Object({ id, guardianUserId: id }),
          body: t.Object({
            expectedVersion: t.Integer({ minimum: 1, maximum: 2_147_483_647 }),
            requestId: id,
          }),
        },
      )
      // O escritor unilateral antigo nunca representa a concordância bilateral.
      .patch(
        '/auth/profiles/:id/guardians/:guardianUserId',
        async ({ headers, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const { recentAuthentication } = await parentSession(headers)
          if (!recentAuthentication) throw new ParentReauthenticationRequiredError()
          throw new GuardianAgreementRequiredError()
        },
        {
          params: t.Object({ id, guardianUserId: id }),
          body: t.Object({
            permissions: t.Array(t.String({ maxLength: 40 }), { minItems: 1, maxItems: 4 }),
            expectedVersion: t.Integer({ minimum: 1, maximum: 2_147_483_647 }),
            requestId: id,
          }),
        },
      )
      // Caminho distinto: um BFF novo nunca aciona o escritor de um Auth antigo.
      .post(
        '/auth/profiles/:id/guardian-permission-changes',
        async ({ headers, body, params, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          const { actor, recentAuthentication } = await parentSession(headers)
          if (!deps.governance) throw new FamilyAuthorityUnavailableError()
          return deps.governance.requestPermissions(
            actor,
            { profileId: params.id, ...body },
            recentAuthentication,
          )
        },
        {
          params: t.Object({ id }),
          body: t.Object({
            guardianUserId: id,
            permissions: t.Array(t.String({ maxLength: 40 }), { minItems: 1, maxItems: 4 }),
            expectedVersion: t.Integer({ minimum: 1, maximum: 2_147_483_647 }),
            requestId: id,
          }),
          response: {
            200: GuardianGovernanceReceiptSchema,
          },
        },
      )
  )
}

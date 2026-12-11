import { RequestLearnerRemovalSchema } from '@sistemazero/core/account-removal/learner'
import { ConsentSelectionSchema, RecordConsentCommandSchema } from '@sistemazero/core/consents'
import {
  AdultLearnerDelegationCommandSchema,
  AdultLearnerOwnershipReplySchema,
  AdultLearnerStudyGrantsQuerySchema,
  FamilyContinuityClaimCommandSchema,
  FamilyContinuityDirectoryQuerySchema,
  FamilyContinuityInvitationCommandSchema,
  FamilyContinuityStudyCodeCommandSchema,
  FamilyContinuityTokenCommandSchema,
  FamilyContinuityWithdrawCommandSchema,
} from '@sistemazero/core/family-continuity'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { ConsentService } from '../../../application/consents/consent.service'
import type { FamilyContinuityService } from '../../../application/profiles/family-continuity.service'
import { requireOwnRegularSession } from '../../../domain/guardian-session/own-regular-session'
import type { TokenIssuer } from '../../../domain/ports/token-issuer.port'
import type { DrizzleLearnerRemovalRepository } from '../../../infrastructure/persistence/drizzle/learner-removal.repository'
import { readInternalBearerClaims } from '../internal-bearer-session'

/** Preparação: compor junto da UI, dos escritores e da continuidade financeira, nunca isoladamente. */
export function familyContinuityRoutes(deps: {
  service: FamilyContinuityService
  consents: ConsentService
  tokenIssuer: TokenIssuer
  internalToken: string | undefined
}) {
  const claims = (headers: Record<string, string | undefined>) =>
    readInternalBearerClaims(headers, deps.tokenIssuer, deps.internalToken)
  const profileParams = z.strictObject({ profileId: IdentityUuidSchema })
  return new Elysia({ prefix: '/auth/family-continuity' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/own',
      async ({ headers }) => ({
        ownership: await deps.service.readOwn(await claims(headers)),
      }),
      { response: AdultLearnerOwnershipReplySchema },
    )
    .get(
      '/profiles/:profileId/study-grants',
      async ({ headers, params, query }) =>
        deps.service.readOwnStudyGrants(await claims(headers), {
          ...query,
          profileId: params.profileId,
        }),
      {
        params: profileParams,
        query: AdultLearnerStudyGrantsQuerySchema.omit({ profileId: true }),
      },
    )
    .delete(
      '/profiles/:profileId/study-grants/:grantId',
      async ({ headers, params }) =>
        deps.service.revokeOwnStudyGrant(await claims(headers), params),
      { params: profileParams.extend({ grantId: IdentityUuidSchema }) },
    )
    .post(
      '/preview',
      async ({ headers, body }) => deps.service.preview(await claims(headers), body),
      { body: FamilyContinuityTokenCommandSchema },
    )
    .get(
      '/directory',
      async ({ headers, query }) => deps.service.readDirectory(await claims(headers), query),
      { query: FamilyContinuityDirectoryQuerySchema },
    )
    .get(
      '/profiles/:profileId/preferences',
      async ({ headers, params, query }) =>
        deps.service.readPreferences(await claims(headers), {
          ...query,
          profileId: params.profileId,
        }),
      { params: profileParams, query: FamilyContinuityDirectoryQuerySchema },
    )
    .post(
      '/consents/review',
      async ({ headers, body }) =>
        deps.consents.reviewAsOwner(requireOwnRegularSession(await claims(headers)), body),
      { body: ConsentSelectionSchema },
    )
    .post(
      '/consents',
      async ({ headers, body }) =>
        deps.consents.recordAsOwner(requireOwnRegularSession(await claims(headers)), body),
      { body: RecordConsentCommandSchema },
    )
    .post(
      '/invitations',
      async ({ headers, body }) => deps.service.invite(await claims(headers), body),
      { body: FamilyContinuityInvitationCommandSchema },
    )
    .post(
      '/invitations/withdraw',
      async ({ headers, body }) => deps.service.withdraw(await claims(headers), body),
      { body: FamilyContinuityWithdrawCommandSchema },
    )
    .post('/claim', async ({ headers, body }) => deps.service.claim(await claims(headers), body), {
      body: FamilyContinuityClaimCommandSchema,
    })
    .put(
      '/delegations',
      async ({ headers, body }) => deps.service.delegate(await claims(headers), body),
      { body: AdultLearnerDelegationCommandSchema },
    )
    .post(
      '/study-codes',
      async ({ headers, body }) => deps.service.createOwnStudyCode(await claims(headers), body),
      { body: FamilyContinuityStudyCodeCommandSchema },
    )
}

/** A exclusão própria conserva a mesma disponibilidade do worker de exclusão; não condiciona a autonomia. */
export function familyContinuityRemovalRoutes(deps: {
  removal: Pick<DrizzleLearnerRemovalRepository, 'requestOwn' | 'cancelOwn' | 'readOwn'>
  tokenIssuer: TokenIssuer
  internalToken: string | undefined
}) {
  const claims = (headers: Record<string, string | undefined>) =>
    readInternalBearerClaims(headers, deps.tokenIssuer, deps.internalToken)
  const profileParams = z.strictObject({ profileId: IdentityUuidSchema })
  const cancelParams = profileParams.extend({ operationId: IdentityUuidSchema })
  return new Elysia({ prefix: '/auth/family-continuity' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/profiles/:profileId/removal',
      async ({ headers, params }) => ({
        removal: await deps.removal.readOwn(
          requireOwnRegularSession(await claims(headers)),
          params.profileId,
        ),
      }),
      { params: profileParams },
    )
    .post(
      '/profiles/:profileId/removal',
      async ({ headers, params, body }) => ({
        removal: await deps.removal.requestOwn(
          requireOwnRegularSession(await claims(headers)),
          params.profileId,
          body.operationId,
        ),
      }),
      { params: profileParams, body: RequestLearnerRemovalSchema },
    )
    .post(
      '/profiles/:profileId/removal/:operationId/cancel',
      async ({ headers, params }) => ({
        removal: await deps.removal.cancelOwn(
          requireOwnRegularSession(await claims(headers)),
          params.profileId,
          params.operationId,
        ),
      }),
      { params: cancelParams },
    )
}

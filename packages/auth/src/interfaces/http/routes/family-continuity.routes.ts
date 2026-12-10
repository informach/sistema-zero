import {
  AdultLearnerDelegationCommandSchema,
  FamilyContinuityClaimCommandSchema,
  FamilyContinuityInvitationCommandSchema,
  FamilyContinuityStudyCodeCommandSchema,
  FamilyContinuityWithdrawCommandSchema,
} from '@sistemazero/core/family-continuity'
import { Elysia } from 'elysia'
import type { ConsentService } from '../../../application/consents/consent.service'
import type { FamilyContinuityService } from '../../../application/profiles/family-continuity.service'
import { requireOwnRegularSession } from '../../../domain/guardian-session/own-regular-session'
import type { TokenIssuer } from '../../../domain/ports/token-issuer.port'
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
  return new Elysia({ prefix: '/auth/family-continuity' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get('/own', async ({ headers }) => ({
      ownership: await deps.service.readOwn(await claims(headers)),
    }))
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

import { ConsentSelectionSchema, RecordConsentCommandSchema } from '@sistemazero/core/consents'

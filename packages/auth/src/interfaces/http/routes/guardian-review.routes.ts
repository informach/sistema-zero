import {
  AcceptGuardianReviewSchema,
  DecideGuardianReviewSchema,
  GuardianReviewInspectionSchema,
  GuardianReviewLookupPageSchema,
  GuardianReviewPageSchema,
  GuardianReviewPreviewQuerySchema,
  GuardianReviewPreviewSchema,
  GuardianReviewReceiptSchema,
  OpenGuardianDisputeSchema,
  OpenGuardianRecoverySchema,
  OwnGuardianReviewViewSchema,
  PrepareGuardianReviewSchema,
} from '@sistemazero/core/family-identity/guardian-review'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { GuardianReviewService } from '../../../application/guardians/guardian-review.service'
import { resolveParentGatewaySession } from './parent-session'

/** A identidade vem da sessão regular. O repositório confere o papel atual da equipe em cada uso. */
export function guardianReviewRoutes(deps: {
  guardians: GuardianService
  reviews: GuardianReviewService
  internalToken: string | undefined
}) {
  const own = (headers: Record<string, string | undefined>) =>
    resolveParentGatewaySession(headers, {
      service: deps.guardians,
      internalToken: deps.internalToken,
    })
  const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
  const pageFields = {
    after: t.Optional(id),
    limit: t.Optional(t.Numeric({ minimum: 1, maximum: 25, multipleOf: 1 })),
  }
  const page = t.Object(pageFields)
  return new Elysia({ name: 'guardian-review' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/auth/admin/guardian-review-lookup',
      async ({ headers, query }) => {
        const { actor } = await own(headers)
        return deps.reviews.lookup(actor, query)
      },
      {
        query: t.Object({
          ...pageFields,
          kind: t.Union([t.Literal('profile'), t.Literal('person')]),
          q: t.String({ minLength: 3, maxLength: 120 }),
        }),
        response: { 200: GuardianReviewLookupPageSchema },
      },
    )
    .get(
      '/auth/admin/guardian-review-preview',
      async ({ headers, query }) => {
        const { actor, recentAuthentication } = await own(headers)
        return deps.reviews.preview(actor, query, recentAuthentication)
      },
      { query: GuardianReviewPreviewQuerySchema, response: { 200: GuardianReviewPreviewSchema } },
    )
    .get(
      '/auth/guardian-review-cases',
      async ({ headers, query }) => {
        const { actor } = await own(headers)
        return deps.reviews.ownPage(actor, query)
      },
      {
        query: t.Object({ ...pageFields, profileId: t.Optional(id) }),
        response: { 200: GuardianReviewPageSchema },
      },
    )
    .post(
      '/auth/profiles/:id/guardian-disputes',
      async ({ headers, params, body, set }) => {
        const { actor, recentAuthentication } = await own(headers)
        const receipt = await deps.reviews.dispute(
          actor,
          { ...body, profileId: params.id },
          recentAuthentication,
        )
        set.status = 201
        return receipt
      },
      {
        params: t.Object({ id }),
        body: OpenGuardianDisputeSchema.omit({ profileId: true }),
        response: { 201: GuardianReviewReceiptSchema },
      },
    )
    .post(
      '/auth/profiles/:id/guardian-recoveries',
      async ({ headers, params, body, set }) => {
        const { actor, recentAuthentication } = await own(headers)
        const receipt = await deps.reviews.recover(
          actor,
          { ...body, profileId: params.id },
          recentAuthentication,
        )
        set.status = 201
        return receipt
      },
      {
        params: t.Object({ id }),
        body: OpenGuardianRecoverySchema.omit({ profileId: true }),
        response: { 201: GuardianReviewReceiptSchema },
      },
    )
    .get(
      '/auth/guardian-review-cases/:caseId',
      async ({ headers, params }) => {
        const { actor } = await own(headers)
        return deps.reviews.own(actor, params.caseId)
      },
      { params: t.Object({ caseId: id }), response: { 200: OwnGuardianReviewViewSchema } },
    )
    .post(
      '/auth/guardian-review-cases/:caseId/accept',
      async ({ headers, params, body }) => {
        const { actor, recentAuthentication } = await own(headers)
        return deps.reviews.accept(actor, { ...body, caseId: params.caseId }, recentAuthentication)
      },
      {
        params: t.Object({ caseId: id }),
        body: AcceptGuardianReviewSchema.omit({ caseId: true }),
        response: { 200: GuardianReviewReceiptSchema },
      },
    )
    .get(
      '/auth/admin/guardian-review-cases',
      async ({ headers, query }) => {
        const { actor } = await own(headers)
        return deps.reviews.queue(actor, query)
      },
      { query: page, response: { 200: GuardianReviewPageSchema } },
    )
    .post(
      '/auth/admin/guardian-review-cases',
      async ({ headers, body, set }) => {
        const { actor, recentAuthentication } = await own(headers)
        const receipt = await deps.reviews.prepare(actor, body, recentAuthentication)
        set.status = 201
        return receipt
      },
      { body: PrepareGuardianReviewSchema, response: { 201: GuardianReviewReceiptSchema } },
    )
    .get(
      '/auth/admin/guardian-review-cases/:caseId',
      async ({ headers, params }) => {
        const { actor, recentAuthentication } = await own(headers)
        return deps.reviews.inspect(actor, params.caseId, recentAuthentication)
      },
      { params: t.Object({ caseId: id }), response: { 200: GuardianReviewInspectionSchema } },
    )
    .post(
      '/auth/admin/guardian-review-cases/:caseId/decision',
      async ({ headers, params, body }) => {
        const { actor, recentAuthentication } = await own(headers)
        return deps.reviews.decide(actor, { ...body, caseId: params.caseId }, recentAuthentication)
      },
      {
        params: t.Object({ caseId: id }),
        body: DecideGuardianReviewSchema.omit({ caseId: true }),
        response: { 200: GuardianReviewReceiptSchema },
      },
    )
}

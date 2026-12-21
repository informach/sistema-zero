import {
  ACTIVITY_LIBRARY_SLUG_PATTERN,
  ActivityLibraryCommercialSearchSchema,
} from '@sistemazero/core/activity-library'
import {
  FamilyLibraryOfferLookupRequestSchema,
  FamilyLibraryOfferPageQuerySchema,
} from '@sistemazero/core/commerce/family-order'
import { FAMILY_QUOTE_MAX_LIBRARIES } from '@sistemazero/core/family-commerce'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN, IdentityUuidSchema } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import type { FamilyPricingService } from '../../../application/family-pricing/family-pricing.service'
import { assertInternalCaller } from '../auth'

export function familyPricingRoutes(deps: {
  activateStaging?: ((ids: string[]) => Promise<unknown>) | undefined
  service: FamilyPricingService
  internalToken: string | undefined
  invalidateOffer: () => void
}) {
  const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
  const terms = t.Object(
    {
      version: t.String({ minLength: 1, maxLength: 120 }),
      sha256: t.String({ pattern: '^[a-f0-9]{64}$' }),
      documentUrl: t.String({ pattern: '^https://', maxLength: 2000 }),
    },
    { additionalProperties: false },
  )
  const profiles = t.Integer({ minimum: 0, maximum: 100000 })
  // Cobertura vigente informada pelo checkout interno; o domínio revalida com o schema do Core.
  const coverage = t.Object(
    {
      asOf: t.String({ minLength: 20, maxLength: 40 }),
      activeFamilyPlan: t.Union([
        t.Object(
          {
            includesGame: t.Boolean(),
            includesFreeTools: t.Boolean(),
            includesDigitalCatalog: t.Boolean(),
          },
          { additionalProperties: false },
        ),
        t.Null(),
      ]),
      admittedProfiles: profiles,
      gameCoveredProfiles: profiles,
      freeToolsCoveredProfiles: profiles,
      libraries: t.Array(
        t.Object(
          {
            library: t.String({
              minLength: 2,
              maxLength: 60,
              pattern: ACTIVITY_LIBRARY_SLUG_PATTERN.source,
            }),
            coveredProfiles: profiles,
          },
          { additionalProperties: false },
        ),
        { maxItems: FAMILY_QUOTE_MAX_LIBRARIES },
      ),
    },
    { additionalProperties: false },
  )
  const internal = (headers: Record<string, string | undefined>) => {
    if (!deps.internalToken?.trim()) throw new UnauthorizedError('Origem interna não configurada.')
    assertInternalCaller(headers['x-internal-token'], deps.internalToken)
  }
  const operator = (headers: Record<string, string | undefined>) => {
    internal(headers)
    if (
      headers['x-auth-user-status'] !== 'active' ||
      !['admin', 'superadmin'].includes(headers['x-auth-user-role'] ?? '') ||
      headers['x-auth-impersonator-id']
    )
      throw new ForbiddenError('Esta operação exige a gestão comercial autenticada.')
    const actor = IdentityUuidSchema.safeParse(headers['x-auth-user-id'])
    if (!actor.success) throw new UnauthorizedError('Identidade comercial ausente.')
    return actor.data
  }
  const checkout = (headers: Record<string, string | undefined>) => {
    internal(headers)
    if (headers['x-auth-user-id'] || headers['x-auth-impersonator-id'])
      throw new ForbiddenError('Use o fluxo interno do checkout.')
  }
  return new Elysia()
    .onRequest(({ request, set }) => {
      const path = new URL(request.url).pathname
      if (
        path === '/catalog/internal/family-prices/libraries' ||
        path === '/catalog/internal/family-prices/libraries/lookup'
      )
        set.headers['cache-control'] = 'private, no-store'
    })
    .get('/catalog/admin/family-prices/source', ({ headers, set }) => {
      operator(headers)
      set.headers['cache-control'] = 'private, no-store'
      return deps.service.source()
    })
    .post(
      '/catalog/admin/family-prices/source/library',
      ({ headers, body, set }) => {
        operator(headers)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.librarySource(body.libraryId)
      },
      { body: t.Object({ libraryId: id }, { additionalProperties: false }) },
    )
    .post(
      '/catalog/admin/family-prices/libraries/search',
      ({ headers, body, set }) => {
        operator(headers)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.searchLibraries(body)
      },
      { body: ActivityLibraryCommercialSearchSchema },
    )
    .get(
      '/catalog/admin/family-prices/state',
      ({ headers, set, query }) => {
        operator(headers)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.state(query)
      },
      {
        query: t.Object(
          {
            limit: t.Optional(t.String({ pattern: '^[0-9]{1,3}$' })),
            afterOfferId: t.Optional(id),
            afterApprovalId: t.Optional(id),
            productId: t.Optional(id),
            historyOfferId: t.Optional(id),
            revisionBefore: t.Optional(t.String({ pattern: '^[0-9]{1,10}$' })),
            publicationBeforeAt: t.Optional(t.String({ maxLength: 32 })),
            publicationBeforeKind: t.Optional(
              t.Union([t.Literal('publish'), t.Literal('withdraw')]),
            ),
            publicationBeforeId: t.Optional(id),
          },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/catalog/admin/family-prices/activate-staging',
      async ({ headers, body, set }) => {
        operator(headers)
        set.headers['cache-control'] = 'private, no-store'
        if (!deps.activateStaging)
          throw new ForbiddenError('Homologação indisponível neste ambiente.')
        const result = await deps.activateStaging(body.revisionIds)
        deps.invalidateOffer()
        return result
      },
      {
        body: t.Object(
          {
            scope: t.Literal('homologation'),
            revisionIds: t.Array(id, { minItems: 4, maxItems: 4, uniqueItems: true }),
          },
          { additionalProperties: false },
        ),
      },
    )
    .get('/catalog/admin/family-prices/prepared', ({ headers, set }) => {
      operator(headers)
      set.headers['cache-control'] = 'private, no-store'
      return deps.service.prepared()
    })
    .post(
      '/catalog/admin/family-prices/prepare',
      ({ headers, body, set }) => {
        const actorUserId = operator(headers)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.prepareCatalog({ ...body, actorUserId })
      },
      {
        body: t.Object(
          {
            operationId: id,
            expectedSourceSha256: t.String({ pattern: '^[a-f0-9]{64}$' }),
            librarySelection: t.Optional(
              t.Object(
                { libraryId: id, expectedFingerprint: t.String({ pattern: '^[a-f0-9]{64}$' }) },
                { additionalProperties: false },
              ),
            ),
          },
          { additionalProperties: false },
        ),
      },
    )

    .post(
      '/catalog/admin/family-prices/revisions',
      ({ body, headers, set }) => {
        const actorUserId = operator(headers)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.createDraft({ ...body, actorUserId })
      },
      {
        body: t.Object(
          {
            revisionId: id,
            offerId: id,
            expectedPreviousRevision: t.Integer({ minimum: 0, maximum: 2147483646 }),
            sourceCode: t.String({ minLength: 1, maxLength: 120 }),
            terms,
            guaranteeDays: t.Integer({ minimum: 0, maximum: 365 }),
          },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/catalog/admin/family-prices/approvals',
      ({ body, headers, set }) => {
        const actorUserId = operator(headers)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.registerApproval({ ...body, actorUserId })
      },
      {
        body: t.Object(
          {
            approvalId: id,
            kind: t.Union([t.Literal('pricing'), t.Literal('delivery_qualification')]),
            scope: t.Union([t.Literal('homologation'), t.Literal('sale')]),
            revisionIds: t.Array(id, { minItems: 1, maxItems: 100 }),
            documentUrl: t.String({ pattern: '^https://', maxLength: 2000 }),
            documentSha256: t.String({ pattern: '^[a-f0-9]{64}$' }),
          },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/catalog/admin/family-prices/approvals/:id/revoke',
      ({ body, headers, params, set }) => {
        const actorUserId = operator(headers)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.revokeApproval({ ...body, approvalId: params.id, actorUserId })
      },
      {
        params: t.Object({ id }),
        body: t.Object(
          { reason: t.String({ minLength: 1, maxLength: 500 }) },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/catalog/admin/family-prices/revisions/:id/publish',
      async ({ body, headers, params, set }) => {
        const actorUserId = operator(headers)
        set.headers['cache-control'] = 'private, no-store'
        const result = await deps.service.publish({ ...body, revisionId: params.id, actorUserId })
        deps.invalidateOffer()
        return result
      },
      {
        params: t.Object({ id }),
        body: t.Object(
          {
            operationId: id,
            expectedHeadId: t.Union([id, t.Null()]),
            pricingApprovalRecordRef: id,
            deliveryQualificationRecordRef: id,
          },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/catalog/admin/family-prices/revisions/:id/withdraw',
      async ({ body, headers, params, set }) => {
        const actorUserId = operator(headers)
        set.headers['cache-control'] = 'private, no-store'
        await deps.service.withdraw({ ...body, revisionId: params.id, actorUserId })
        deps.invalidateOffer()
        return { state: 'withdrawn' }
      },
      {
        params: t.Object({ id }),
        body: t.Object(
          { operationId: id, reason: t.String({ minLength: 1, maxLength: 500 }) },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/catalog/internal/family-prices/libraries',
      async ({ headers, set, body }) => {
        checkout(headers)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.libraryOffers(body)
      },
      { body: FamilyLibraryOfferPageQuerySchema },
    )
    .post(
      '/catalog/internal/family-prices/libraries/lookup',
      ({ headers, set, body }) => {
        checkout(headers)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.libraryOffer(body)
      },
      { body: FamilyLibraryOfferLookupRequestSchema },
    )
    .post(
      '/catalog/internal/family-prices/quotes',
      ({ headers, body, set }) => {
        checkout(headers)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.quote(body)
      },
      {
        body: t.Object(
          {
            quoteId: id,
            checkoutContextId: id,
            items: t.Array(
              t.Object(
                { offerId: id, quantity: t.Integer({ minimum: 1, maximum: 100000 }) },
                { additionalProperties: false },
              ),
              { minItems: 1, maxItems: 100 },
            ),
            coverage,
          },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/catalog/internal/family-prices/quotes/:id/scope',
      ({ headers, body, params, set }) => {
        checkout(headers)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.scope({ quoteId: params.id, ...body })
      },
      {
        params: t.Object({ id }),
        body: t.Object({ checkoutContextId: id }, { additionalProperties: false }),
      },
    )
    .post(
      '/catalog/internal/family-prices/quotes/:id/claim',
      ({ headers, body, params, set }) => {
        checkout(headers)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.claim({ quoteId: params.id, ...body })
      },
      {
        params: t.Object({ id }),
        body: t.Object(
          { checkoutContextId: id, orderId: id, coverage },
          { additionalProperties: false },
        ),
      },
    )
}

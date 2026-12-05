import {
  AuthorizedLicenseEarlyEndV2Schema,
  AuthorizedProfileSelectionSchema,
  ComponentFulfillmentCommandSchema,
  SubscriptionEndCommandSchema,
} from '@sistemazero/core/commerce/family-order'
import {
  FamilyCommerceCoverageRequestSchema,
  StandaloneCoursePurchasesRequestSchema,
} from '@sistemazero/core/family-commerce'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { FamilyCommerceCoverageService } from '../../../application/commerce/family-commerce-coverage.service'
import type { FulfillPurchasedComponentsService } from '../../../application/commerce/fulfill-purchased-components.service'
import type { StandaloneCoursePurchasesService } from '../../../application/commerce/standalone-course-purchases.service'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
import { assertInternalCaller } from '../auth'

/**
 * Entrega de componentes comprados (P1-05). Só o funil, pelo Gateway (HMAC do consumer `funnel`
 * e credencial exclusiva injetada). O token genérico de outras rotas não serve para entregar compras.
 */
export function commerceFulfillmentRoutes(deps: {
  service: FulfillPurchasedComponentsService
  deliveryToken: string | undefined
  coverage?: Pick<FamilyCommerceCoverageService, 'read'>
  /** Cursos avulsos dos adultos da família (crédito do curso, proposta Família). */
  standaloneCourses?: Pick<StandaloneCoursePurchasesService, 'list'>
}) {
  return new Elysia({ prefix: '/members/internal/commerce' })
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.deliveryToken) throw new UnauthorizedError('Entrega interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.deliveryToken)
      if (headers['x-consumer-id'] !== 'funnel')
        throw new UnauthorizedError('Só o funil entrega compras.')
      if (headers.authorization || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Use o contexto interno da entrega.')
    })
    .onAfterHandle(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .post('/fulfillments', ({ body }) => deps.service.fulfill(body), {
      body: ComponentFulfillmentCommandSchema,
    })
    .post('/profile-selections', ({ body }) => deps.service.selectProfilesAuthorized(body), {
      body: AuthorizedProfileSelectionSchema,
    })
    .post('/subscription-ends', ({ body }) => deps.service.endSubscription(body), {
      body: SubscriptionEndCommandSchema,
    })
    .post('/license-early-ends', ({ body }) => deps.service.endLicenseEarly(body), {
      body: AuthorizedLicenseEarlyEndV2Schema,
    })
    .post(
      '/coverage',
      ({ body }) => {
        if (!deps.coverage) throw new ParentAuthorityUnavailableError()
        return deps.coverage.read(body)
      },
      { body: FamilyCommerceCoverageRequestSchema },
    )
    .post(
      '/standalone-courses',
      ({ body }) => {
        if (!deps.standaloneCourses) throw new ParentAuthorityUnavailableError()
        return deps.standaloneCourses.list(body)
      },
      { body: StandaloneCoursePurchasesRequestSchema },
    )
}

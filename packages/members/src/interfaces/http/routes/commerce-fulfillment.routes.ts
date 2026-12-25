import {
  AuthorizedLicenseEarlyEndV2Schema,
  AuthorizedProfileSelectionSchema,
  ComponentFulfillmentCommandSchema,
  PurchaseRefundCommandSchema,
  SubscriptionEndCommandSchema,
} from '@sistemazero/core/commerce/family-order'
import {
  FamilyCommerceCoverageRequestSchema,
  StandaloneCoursePurchasesRequestSchema,
} from '@sistemazero/core/family-commerce'
import { UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  LiveGroupHoldCommandSchema,
  LiveGroupWithdrawalCommandSchema,
  LiveSeatHoldCommandSchema,
  LiveSeatHoldReleaseCommandSchema,
} from '@sistemazero/core/live'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { FamilyCommerceCoverageService } from '../../../application/commerce/family-commerce-coverage.service'
import type { FulfillPurchasedComponentsService } from '../../../application/commerce/fulfill-purchased-components.service'
import type { StandaloneCoursePurchasesService } from '../../../application/commerce/standalone-course-purchases.service'
import type { LiveService } from '../../../application/live/live.service'
import { LiveUnavailableError } from '../../../domain/live/live.errors'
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
  /** Reserva da vaga de oficina durante a compra (Etapa 4). */
  workshopHolds?: Pick<
    LiveService,
    | 'holdSeat'
    | 'releaseSeatHold'
    | 'holdGroup'
    | 'releaseGroupHold'
    | 'withdrawGroupBooking'
    | 'canceledPurchases'
  >
}) {
  return (
    new Elysia({ prefix: '/members/internal/commerce' })
      .onTransform(({ headers, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        if (!deps.deliveryToken) throw new UnauthorizedError('Entrega interna não configurada.')
        assertInternalCaller(headers['x-internal-token'], deps.deliveryToken)
        if (headers['x-consumer-id'] !== 'funnel')
          throw new UnauthorizedError('Só o funil entrega compras.')
        if (
          headers.authorization ||
          Object.keys(headers).some((name) => name.startsWith('x-auth-'))
        )
          throw new UnauthorizedError('Use o contexto interno da entrega.')
      })
      .onAfterHandle(({ set }) => {
        set.headers['cache-control'] = 'private, no-store'
      })
      .post('/fulfillments', ({ body }) => deps.service.fulfill(body), {
        body: ComponentFulfillmentCommandSchema,
      })
      // A cotação do ingresso reserva a vaga com prazo; a compra abandonada a desfaz.
      .post(
        '/workshop-holds',
        ({ body }) => {
          if (!deps.workshopHolds) throw new LiveUnavailableError('Oficinas indisponíveis agora.')
          return deps.workshopHolds.holdSeat({
            operationId: body.operationId,
            cohortId: body.cohortId,
            accountId: body.accountId,
            learnerId: body.profileId,
            holdMs: body.holdMs ?? null,
          })
        },
        { body: LiveSeatHoldCommandSchema },
      )
      .post(
        '/workshop-holds/:id/release',
        ({ body, params }) => {
          if (!deps.workshopHolds) throw new LiveUnavailableError('Oficinas indisponíveis agora.')
          return deps.workshopHolds.releaseSeatHold(params.id, body.operationId)
        },
        {
          body: LiveSeatHoldReleaseCommandSchema,
          params: z.strictObject({ id: IdentityUuidSchema }),
        },
      )
      // A turma exclusiva: a cotação reserva a turma inteira; a compra abandonada a desfaz.
      .post(
        '/workshop-groups',
        ({ body }) => {
          if (!deps.workshopHolds) throw new LiveUnavailableError('Oficinas indisponíveis agora.')
          return deps.workshopHolds.holdGroup({
            operationId: body.operationId,
            cohortId: body.cohortId,
            accountId: body.accountId,
            holdMs: body.holdMs ?? null,
          })
        },
        { body: LiveGroupHoldCommandSchema },
      )
      .post(
        '/workshop-groups/:cohortId/release',
        ({ body, params }) => {
          if (!deps.workshopHolds) throw new LiveUnavailableError('Oficinas indisponíveis agora.')
          return deps.workshopHolds.releaseGroupHold(params.cohortId, body.operationId)
        },
        {
          body: LiveSeatHoldReleaseCommandSchema,
          params: z.strictObject({ cohortId: IdentityUuidSchema }),
        },
      )
      // A desistência da turma exclusiva no prazo (CDC, art. 49): o funil pede antes de devolver.
      .post(
        '/workshop-groups/:cohortId/withdraw',
        ({ body, params }) => {
          if (!deps.workshopHolds) throw new LiveUnavailableError('Oficinas indisponíveis agora.')
          return deps.workshopHolds.withdrawGroupBooking(params.cohortId, body)
        },
        {
          body: LiveGroupWithdrawalCommandSchema,
          params: z.strictObject({ cohortId: IdentityUuidSchema }),
        },
      )
      // As compras das turmas canceladas por não formar (técnica 08, seção 11): o funil devolve.
      .post(
        '/workshop-cancellations',
        () => {
          if (!deps.workshopHolds) throw new LiveUnavailableError('Oficinas indisponíveis agora.')
          return deps.workshopHolds.canceledPurchases()
        },
        { body: z.strictObject({}) },
      )
      .post('/profile-selections', ({ body }) => deps.service.selectProfilesAuthorized(body), {
        body: AuthorizedProfileSelectionSchema,
      })
      .post('/subscription-ends', ({ body }) => deps.service.endSubscription(body), {
        body: SubscriptionEndCommandSchema,
      })
      .post('/purchase-refunds', ({ body }) => deps.service.refundPurchase(body), {
        body: PurchaseRefundCommandSchema,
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
  )
}

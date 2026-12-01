import {
  ComponentFulfillmentCommandSchema,
  ProfileSelectionCommandSchema,
} from '@sistemazero/core/commerce/family-order'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { FulfillPurchasedComponentsService } from '../../../application/commerce/fulfill-purchased-components.service'
import { assertInternalCaller } from '../auth'

/**
 * Entrega de componentes comprados (P1-05). Só o funil, pelo Gateway (HMAC do consumer `funnel`
 * e token interno injetado). Nenhum cabeçalho de identidade do navegador é aceito.
 */
export function commerceFulfillmentRoutes(deps: {
  service: FulfillPurchasedComponentsService
  internalToken: string | undefined
}) {
  return new Elysia({ prefix: '/members/internal/commerce' })
    .onTransform(({ headers }) => {
      if (!deps.internalToken) throw new UnauthorizedError('Entrega interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      if (headers['x-consumer-id'] !== 'funnel')
        throw new UnauthorizedError('Só o funil entrega compras.')
      if (Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Use o contexto interno da entrega.')
    })
    .onAfterHandle(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .post('/fulfillments', ({ body }) => deps.service.fulfill(body), {
      body: ComponentFulfillmentCommandSchema,
    })
    .post('/profile-selections', ({ body }) => deps.service.selectProfiles(body), {
      body: ProfileSelectionCommandSchema,
    })
}

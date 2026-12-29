import { Elysia } from 'elysia'
import type { FulfillPurchasedComponentsService } from '../../src/application/commerce/fulfill-purchased-components.service'
import { commerceFulfillmentRoutes } from '../../src/interfaces/http/routes/commerce-fulfillment.routes'
export function commerceFulfillmentTestServer(
  service: FulfillPurchasedComponentsService,
  deliveryToken: string,
) {
  const app = new Elysia()
    .onError(({ code }) => {
      if (code === 'VALIDATION')
        return new Response(JSON.stringify({ error: { code: 'VALIDATION_ERROR' } }), {
          status: 400,
          headers: { 'content-type': 'application/json' },
        })
    })
    .use(commerceFulfillmentRoutes({ service, deliveryToken }))
  return Bun.serve({ port: 0, fetch: app.fetch })
}

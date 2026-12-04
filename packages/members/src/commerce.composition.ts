import { FulfillPurchasedComponentsService } from './application/commerce/fulfill-purchased-components.service'
import { StandaloneCoursePurchasesService } from './application/commerce/standalone-course-purchases.service'
import {
  familyCommerceAuthority,
  familyCommerceCoverageHttpDeps,
} from './family-commerce-coverage.composition'
import { createEarlyExitIntentHttpGateway } from './infrastructure/gateways/early-exit-intent-http.gateway'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzlePurchaseFulfillmentRepository } from './infrastructure/persistence/drizzle/purchase-fulfillment.repository'
import { DrizzleStandaloneCoursePurchaseReader } from './infrastructure/persistence/drizzle/standalone-course-purchases.repository'

/**
 * Módulo de entrega de compras (P1-05), separado do `composition-root`. Usa os direitos da P1-03
 * dentro de uma transação por comando comercial, incluindo recibo e todas as alocações.
 */
export function commerceFulfillmentHttpDeps(input: {
  db: Database
  clock: () => Date
  env: Readonly<{
    MEMBERS_COMMERCE_DELIVERY_TOKEN?: string
    GATEWAY_URL?: string
    MEMBERS_HMAC_SECRET?: string
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
  }>
}) {
  return {
    commerceFulfillment: {
      service: new FulfillPurchasedComponentsService({
        purchases: new DrizzlePurchaseFulfillmentRepository(input.db),
        clock: input.clock,
        earlyExitIntents: createEarlyExitIntentHttpGateway({
          gatewayUrl: input.env.GATEWAY_URL,
          hmacSecret: input.env.MEMBERS_HMAC_SECRET,
          clock: input.clock,
        }),
        authority: familyCommerceAuthority(input),
      }),
      deliveryToken: input.env.MEMBERS_COMMERCE_DELIVERY_TOKEN,
      coverage: familyCommerceCoverageHttpDeps(input),
      standaloneCourses: new StandaloneCoursePurchasesService({
        reader: new DrizzleStandaloneCoursePurchaseReader(input.db),
        clock: input.clock,
      }),
    },
  }
}

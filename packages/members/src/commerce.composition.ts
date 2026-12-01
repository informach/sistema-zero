import { FulfillPurchasedComponentsService } from './application/commerce/fulfill-purchased-components.service'
import { DrizzleAccessRightsRepository } from './infrastructure/persistence/drizzle/access-rights.repository'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzlePurchaseSourceReader } from './infrastructure/persistence/drizzle/purchase-source.reader'

/**
 * Módulo de entrega de compras (P1-05), separado do `composition-root`. Usa os direitos da P1-03
 * só por chamada (aplicar fonte, alocar perfil), sem alterar aquele módulo.
 */
export function commerceFulfillmentHttpDeps(input: {
  db: Database
  clock: () => Date
  env: Readonly<{ INTERNAL_API_TOKEN?: string }>
}) {
  return {
    commerceFulfillment: {
      service: new FulfillPurchasedComponentsService({
        rights: new DrizzleAccessRightsRepository(input.db),
        sources: new DrizzlePurchaseSourceReader(input.db),
        clock: input.clock,
      }),
      internalToken: input.env.INTERNAL_API_TOKEN,
    },
  }
}

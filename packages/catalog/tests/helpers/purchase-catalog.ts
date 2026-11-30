import { fileURLToPath } from 'node:url'
import { createLogger } from '@sistemazero/core/logging'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { CreateOfferService } from '../../src/application/create-offer/create-offer.service'
import { CreateProductService } from '../../src/application/create-product/create-product.service'
import { GetOfferService } from '../../src/application/get-offer/get-offer.service'
import { GetProductService } from '../../src/application/get-product/get-product.service'
import { QuoteOfferService } from '../../src/application/quote-offer/quote-offer.service'
import { RedeemCouponService } from '../../src/application/redeem-coupon/redeem-coupon.service'
import { ResolveOfferEntitlementsService } from '../../src/application/resolve-offer-entitlements/resolve-offer-entitlements.service'
import { UpdateOfferService } from '../../src/application/update-offer/update-offer.service'
import { MicroCache } from '../../src/infrastructure/cache/micro-cache'
import { DrizzleCouponRepository } from '../../src/infrastructure/persistence/drizzle/coupon.repository'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleOfferRepository } from '../../src/infrastructure/persistence/drizzle/offer.repository'
import { DrizzleProductRepository } from '../../src/infrastructure/persistence/drizzle/product.repository'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { catalogRoutes } from '../../src/interfaces/http/routes/catalog.routes'

/** Real Catalog SQL/services/HTTP. No success stub for price, fulfillment or delivery. */
export async function createPurchaseCatalogRig() {
  const connection = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl, {
    max: 2,
  })
  try {
    await migrate(connection.db, {
      migrationsFolder: fileURLToPath(
        new URL('../../src/infrastructure/persistence/drizzle/migrations/', import.meta.url),
      ),
      migrationsTable: 'catalog_migrations',
    })
    const products = new DrizzleProductRepository(connection.db),
      offers = new DrizzleOfferRepository(connection.db),
      coupons = new DrizzleCouponRepository(connection.db),
      logger = createLogger({ level: 'error', pretty: false }),
      resolver = new ResolveOfferEntitlementsService(products),
      quote = new QuoteOfferService(offers, coupons, products, resolver),
      getOffer = new GetOfferService(offers, products, resolver, logger),
      token = crypto.randomUUID()
    const appFor = (internalToken: string | undefined) =>
      new Elysia()
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const result = buildErrorResponse({ code, error, logger })
          set.status = result.status
          return result.body
        })
        .use(
          catalogRoutes({
            logger,
            getOffer,
            getProduct: new GetProductService(products, offers),
            quoteOffer: quote,
            redeemCoupon: new RedeemCouponService(coupons, logger),
            internalToken,
            offerCache: new MicroCache(0),
            productCache: new MicroCache(0),
          }),
        )
    const app = appFor(token),
      server = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: app.fetch })
    return {
      connection,
      token,
      appFor,
      createProduct: new CreateProductService(products, logger),
      createOffer: new CreateOfferService(offers, products, resolver, logger),
      updateOffer: new UpdateOfferService(offers, products, resolver, logger),
      async request(slug: string, options: { public?: boolean; token?: string } = {}) {
        return fetch(
          new URL(
            options.public
              ? `/catalog/offers/${slug}/quote`
              : `/catalog/internal/offers/${slug}/purchase-quote`,
            server.url,
          ),
          {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              ...(options.token ? { 'x-internal-token': options.token } : {}),
            },
            body: '{}',
          },
        )
      },
      async purchaseQuote(slug: string) {
        const response = await this.request(slug, { token })
        return { status: response.status, body: await response.json() }
      },
      async dispose() {
        server.stop(true)
        await connection.close()
      },
    }
  } catch (error) {
    await connection.close()
    throw error
  }
}

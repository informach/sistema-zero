import { createLogger, type Logger } from '@sistemazero/core/logging'
import { CampaignCouponService } from './application/campaign-coupon/campaign-coupon.service'
import { CreateCouponService } from './application/create-coupon/create-coupon.service'
import { CreateOfferService } from './application/create-offer/create-offer.service'
import { CreateProductService } from './application/create-product/create-product.service'
import { FamilyPricingService } from './application/family-pricing/family-pricing.service'
import { GetOfferService } from './application/get-offer/get-offer.service'
import { GetProductService } from './application/get-product/get-product.service'
import { ListCouponsService } from './application/list-coupons/list-coupons.service'
import { ListOffersService } from './application/list-offers/list-offers.service'
import { ListProductsService } from './application/list-products/list-products.service'
import { QuoteOfferService } from './application/quote-offer/quote-offer.service'
import { RedeemCouponService } from './application/redeem-coupon/redeem-coupon.service'
import { ResolveOfferEntitlementsService } from './application/resolve-offer-entitlements/resolve-offer-entitlements.service'
import { UpdateCouponService } from './application/update-coupon/update-coupon.service'
import { UpdateOfferService } from './application/update-offer/update-offer.service'
import { UpdateProductService } from './application/update-product/update-product.service'
import type { Env } from './infrastructure/config/env'
import { CampaignPolicyHttpClient } from './infrastructure/gateways/campaign-policy.client'
import { MembersLibraryDirectoryHttpClient } from './infrastructure/gateways/members-library-directory.client'
import { withSentryMirror } from './infrastructure/observability/sentry'
import { DrizzleCouponRepository } from './infrastructure/persistence/drizzle/coupon.repository'
import { createDbConnection, type DbConnection } from './infrastructure/persistence/drizzle/db'
import { DrizzleFamilyPricingRepository } from './infrastructure/persistence/drizzle/family-pricing.repository'
import {
  activateFamilyStaging,
  inFamilyStaging,
  stagingTerms,
} from './infrastructure/persistence/drizzle/family-staging-activation'
import { DrizzleOfferRepository } from './infrastructure/persistence/drizzle/offer.repository'
import { DrizzleProductRepository } from './infrastructure/persistence/drizzle/product.repository'
import { createServer } from './interfaces/http/server'

export interface Application {
  logger: Logger
  start(): Promise<void>
  stop(): Promise<void>
}

/**
 * Raiz de composição (injeção de dependências). ÚNICO lugar onde adapters
 * concretos são instanciados e plugados nos ports.
 */
export function createApplication(env: Env): Application {
  // Espelho do Sentry: TODO log de nível ERROR vira evento alertável (a convenção
  // do monorepo é "log ERROR = sinal alertável"). No-op sem SENTRY_DSN.
  const logger = withSentryMirror(
    createLogger({
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
      pretty: env.NODE_ENV !== 'production',
    }),
  )

  const connection: DbConnection = createDbConnection(env.DATABASE_URL, {
    max: env.DATABASE_POOL_MAX,
  })
  const db = connection.db

  // Adapters
  const products = new DrizzleProductRepository(db)
  const offers = new DrizzleOfferRepository(db)
  const coupons = new DrizzleCouponRepository(db)

  // Serviços de domínio/aplicação
  const resolver = new ResolveOfferEntitlementsService(products)
  const getOffer = new GetOfferService(offers, products, resolver, logger)
  const getProduct = new GetProductService(products, offers)
  const listProducts = new ListProductsService(products)
  const listOffers = new ListOffersService(offers, products)
  const listCoupons = new ListCouponsService(coupons)
  const quoteOffer = new QuoteOfferService(
    offers,
    coupons,
    products,
    resolver,
    new CampaignPolicyHttpClient({
      baseUrl: env.REFERRALS_BASE_URL,
      internalToken: env.REFERRALS_INTERNAL_TOKEN,
    }),
  )
  const redeemCoupon = new RedeemCouponService(coupons, logger)
  const createProduct = new CreateProductService(products, logger)
  const updateProduct = new UpdateProductService(products, logger, offers)
  const createOffer = new CreateOfferService(offers, products, resolver, logger)
  const updateOffer = new UpdateOfferService(offers, products, resolver, logger)
  const createCoupon = new CreateCouponService(coupons, offers, products, logger)
  const updateCoupon = new UpdateCouponService(coupons, offers, products, logger)

  // Readiness (`/readyz`, healthcheck do Railway): a réplica só é promovida
  // quando o banco responde — sem isto o redeploy promove uma réplica que ainda
  // não fala com o Postgres e o gateway vê 5xx.
  const readiness = async () => {
    const checks: Record<string, string> = { db: 'ok' }
    try {
      await connection.sql`select 1`
    } catch {
      checks.db = 'error'
    }
    return { ready: checks.db === 'ok', checks }
  }

  const server = createServer({
    ...(inFamilyStaging(process.env) &&
    env.FAMILY_COMMERCE_ENABLED &&
    env.FAMILY_CHECKOUT_TERMS_VERSION === stagingTerms.version
      ? {
          activateStaging: (ids: string[]) => activateFamilyStaging(db, ids, new Date()),
        }
      : {}),
    familyPricing: new FamilyPricingService(
      new DrizzleFamilyPricingRepository(db, {
        newId: () => crypto.randomUUID(),
        quoteTtlSeconds: env.FAMILY_QUOTE_TTL_SECONDS,
        checkoutTermsVersion: env.FAMILY_CHECKOUT_TERMS_VERSION ?? null,
        libraryDirectory: new MembersLibraryDirectoryHttpClient({
          baseUrl: env.MEMBERS_BASE_URL,
          internalToken: env.MEMBERS_INTERNAL_TOKEN,
        }),
      }),
      () => new Date(),
      env.FAMILY_COMMERCE_ENABLED,
    ),
    campaignCoupon: new CampaignCouponService(coupons, offers, products),
    env,
    logger,
    readiness,
    getOffer,
    getProduct,
    listProducts,
    listOffers,
    listCoupons,
    quoteOffer,
    redeemCoupon,
    createProduct,
    updateProduct,
    createOffer,
    updateOffer,
    createCoupon,
    updateCoupon,
  })

  return {
    logger,
    async start() {
      // `::` = dual-stack (IPv4+IPv6) — necessário p/ o private networking do
      // Railway (`catalog.railway.internal` resolve IPv6).
      server.listen({ port: env.PORT, hostname: env.HOST })
      logger.info('http.listening', { port: env.PORT, host: env.HOST })
    },
    async stop() {
      await server.stop()
      await connection.close()
      logger.info('app.stopped')
    },
  }
}

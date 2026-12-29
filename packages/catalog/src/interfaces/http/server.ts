import { swagger } from '@elysiajs/swagger'
import { PayloadTooLargeError } from '@sistemazero/core/http'
import type { Logger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import type { CampaignCouponService } from '../../application/campaign-coupon/campaign-coupon.service'
import type { CreateCouponService } from '../../application/create-coupon/create-coupon.service'
import type { CreateOfferService } from '../../application/create-offer/create-offer.service'
import type { CreateProductService } from '../../application/create-product/create-product.service'
import type { FamilyPricingService } from '../../application/family-pricing/family-pricing.service'
import type { GetOfferService } from '../../application/get-offer/get-offer.service'
import type { GetProductService } from '../../application/get-product/get-product.service'
import type { ListCouponsService } from '../../application/list-coupons/list-coupons.service'
import type { ListOffersService } from '../../application/list-offers/list-offers.service'
import type { ListProductsService } from '../../application/list-products/list-products.service'
import type { OfferView } from '../../application/mappers/offer-view'
import type { PublicProductView } from '../../application/mappers/product-view'
import type { QuoteOfferService } from '../../application/quote-offer/quote-offer.service'
import type { RedeemCouponService } from '../../application/redeem-coupon/redeem-coupon.service'
import type { UpdateCouponService } from '../../application/update-coupon/update-coupon.service'
import type { UpdateOfferService } from '../../application/update-offer/update-offer.service'
import type { UpdateProductService } from '../../application/update-product/update-product.service'
import { MicroCache } from '../../infrastructure/cache/micro-cache'
import type { Env } from '../../infrastructure/config/env'
import { buildErrorResponse } from './error-handler'
import { isOversizeBody, markOversizeBody } from './raw-body'
import { adminRoutes } from './routes/admin.routes'
import { adminReadRoutes } from './routes/admin-read.routes'
import { campaignCouponRoutes } from './routes/campaign-coupon.routes'
import { catalogRoutes } from './routes/catalog.routes'
import { familyPricingRoutes } from './routes/family-pricing.routes'
import { healthRoutes, type ReadinessProbe } from './routes/health.routes'

export interface HttpDeps {
  activateStaging?: (ids: string[]) => Promise<unknown>
  familyPricing: FamilyPricingService
  env: Env
  logger: Logger
  /** Probe de readiness (`/readyz`): banco alcançável. */
  readiness: ReadinessProbe
  getOffer: GetOfferService
  getProduct: GetProductService
  listProducts: ListProductsService
  listOffers: ListOffersService
  listCoupons: ListCouponsService
  quoteOffer: QuoteOfferService
  campaignCoupon?: CampaignCouponService
  redeemCoupon: RedeemCouponService
  createProduct: CreateProductService
  updateProduct: UpdateProductService
  createOffer: CreateOfferService
  updateOffer: UpdateOfferService
  createCoupon: CreateCouponService
  updateCoupon: UpdateCouponService
}

/**
 * Monta a aplicação Elysia do catálogo: limite de corpo (anti-DoS), tratamento
 * central de erros, Swagger (fora de produção), rotas públicas de leitura e
 * rotas admin de escrita.
 */
export function createServer(deps: HttpDeps) {
  const app = new Elysia({
    serve: { maxRequestBodySize: deps.env.MAX_REQUEST_BODY_BYTES },
  })
    .onParse({ as: 'global' }, async ({ request, contentType }) => {
      const maxBytes = deps.env.MAX_REQUEST_BODY_BYTES
      const declared = Number(request.headers.get('content-length') ?? '0')
      if (Number.isFinite(declared) && declared > maxBytes) {
        markOversizeBody(request)
        return undefined
      }
      if (contentType?.includes('application/json')) {
        const text = await request.text()
        // Rede de segurança caso o Content-Length minta/esteja ausente.
        if (Buffer.byteLength(text, 'utf8') > maxBytes) {
          markOversizeBody(request)
          return {}
        }
        return text.length > 0 ? JSON.parse(text) : {}
      }
      return undefined
    })
    // Guarda primária do tamanho é o `maxRequestBodySize` do Bun.serve (413 automático);
    // este é o caminho EXPLÍCITO de 413 quando o `onParse` marcou um corpo acima do teto
    // (Content-Length ausente/mentindo). Sem isto, o `markOversizeBody` seria código morto.
    .onBeforeHandle({ as: 'global' }, ({ request }) => {
      if (isOversizeBody(request)) throw new PayloadTooLargeError()
    })
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger: deps.logger })
      set.status = status
      return body
    })

  if (deps.env.NODE_ENV !== 'production') {
    app.use(
      swagger({
        path: '/swagger',
        documentation: {
          info: {
            title: 'Sistema Zero — Catalog API',
            version: '0.1.0',
            description:
              'Catálogo: produtos, combos e ofertas (fonte da verdade comercial) + resolução de entitlements.',
          },
        },
      }),
    )
  }

  // Micro-cache das leituras públicas por slug: ausente → 30s em produção
  // (corta ~6-8 queries por render da página de vendas), 0 fora dela (admin/dev
  // veem edição refletida na hora; testes determinísticos).
  const publicCacheTtlMs =
    deps.env.PUBLIC_CACHE_TTL_MS ?? (deps.env.NODE_ENV === 'production' ? 30_000 : 0)
  const offerCache = new MicroCache<OfferView | null>(publicCacheTtlMs)
  const productCache = new MicroCache<PublicProductView | null>(publicCacheTtlMs)

  return app
    .use(
      familyPricingRoutes({
        service: deps.familyPricing,
        internalToken: deps.env.INTERNAL_API_TOKEN,
        activateStaging: deps.activateStaging,
        invalidateOffer: () => {
          offerCache.clear()
          productCache.clear()
        },
      }),
    )
    .use(
      deps.campaignCoupon
        ? campaignCouponRoutes(deps.campaignCoupon, deps.env.INTERNAL_API_TOKEN)
        : new Elysia(),
    )
    .use(healthRoutes(deps.readiness))
    .use(
      catalogRoutes({
        listOffers: deps.listOffers,
        logger: deps.logger,
        getOffer: deps.getOffer,
        getProduct: deps.getProduct,
        quoteOffer: deps.quoteOffer,
        redeemCoupon: deps.redeemCoupon,
        internalToken: deps.env.INTERNAL_API_TOKEN,
        publicCacheTtlMs,
        offerCache,
        productCache,
      }),
    )
    .use(
      adminRoutes({
        requireAdminEnabled: deps.env.REQUIRE_ADMIN,
        internalToken: deps.env.INTERNAL_API_TOKEN,
        createProduct: deps.createProduct,
        updateProduct: deps.updateProduct,
        createOffer: deps.createOffer,
        updateOffer: deps.updateOffer,
        createCoupon: deps.createCoupon,
        updateCoupon: deps.updateCoupon,
        offerCache,
        productCache,
      }),
    )
    .use(
      adminReadRoutes({
        requireAdminEnabled: deps.env.REQUIRE_ADMIN,
        internalToken: deps.env.INTERNAL_API_TOKEN,
        listProducts: deps.listProducts,
        getProduct: deps.getProduct,
        listOffers: deps.listOffers,
        listCoupons: deps.listCoupons,
      }),
    )
}

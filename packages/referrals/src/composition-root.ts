import { createLogger, type Logger, serializeError } from '@sistemazero/core/logging'
import { FAMILY_REFERRAL_BONUS } from '@sistemazero/core/referrals'
import { AcquisitionMaintenanceService } from './application/acquisitions/acquisition-maintenance.service'
import { AcquisitionReportsService } from './application/acquisitions/acquisition-reports.service'
import { AmbassadorOffersService } from './application/ambassador-offers/ambassador-offers.service'
import { AmbassadorAdminService } from './application/ambassadors/ambassador-admin.service'
import { CampaignAdminService } from './application/campaigns/campaign-admin.service'
import { BonusReconciliationService } from './application/conversions/bonus-reconciliation.service'
import { RecordConversionService } from './application/conversions/record-conversion.service'
import { SweepConversionsService } from './application/conversions/sweep-conversions.service'
import { CourseBenefitAdminService } from './application/course-benefits/course-benefit-admin.service'
import { CreateInviteService } from './application/invites/create-invite.service'
import { ReferralLinkService } from './application/links/referral-link.service'
import { RedeemScholarshipService } from './application/redeem-scholarship/redeem-scholarship.service'
import type { Env } from './infrastructure/config/env'
import { BonusAdminAuthorityClient } from './infrastructure/gateways/bonus-admin-authority.client'
import { BonusFinancialSourceClient } from './infrastructure/gateways/bonus-financial-source.client'
import { CampaignCouponCatalogHttpClient } from './infrastructure/gateways/campaign-coupon-catalog.client'
import { CatalogHttpClient } from './infrastructure/gateways/catalog-http.client'
import {
  createNullReferralsGateway,
  createReferralsGatewayClient,
} from './infrastructure/gateways/gateway.client'
import { GiftOfferCatalogHttpClient } from './infrastructure/gateways/gift-offer-catalog.client'
import { PaymentsHttpClient } from './infrastructure/gateways/payments-http.client'
import { withSentryMirror } from './infrastructure/observability/sentry'
import { DrizzleAcquisitionRepository } from './infrastructure/persistence/drizzle/acquisition.repository'
import { DrizzleAmbassadorOfferRepository } from './infrastructure/persistence/drizzle/ambassador-offer.repository'
import { DrizzleBonusReconciliationRepository } from './infrastructure/persistence/drizzle/bonus-reconciliation.repository'
import { DrizzleCampaignRepository } from './infrastructure/persistence/drizzle/campaign.repository'
import { DrizzleCourseBenefitRepository } from './infrastructure/persistence/drizzle/course-benefit.repository'
import { createDbConnection } from './infrastructure/persistence/drizzle/db'
import { DrizzleProcessedWebhookStore } from './infrastructure/persistence/drizzle/processed-webhook.store'
import { DrizzleReferralRepository } from './infrastructure/persistence/drizzle/referral.repository'
import { createServer } from './interfaces/http/server'

export interface Application {
  logger: Logger
  start(): Promise<void>
  stop(): Promise<void>
}

export function createApplication(env: Env): Application {
  const logger = withSentryMirror(
    createLogger({ level: env.NODE_ENV === 'production' ? 'info' : 'debug' }),
  )

  const connection = createDbConnection(env.DATABASE_URL, { max: env.DATABASE_POOL_MAX })
  const repo = new DrizzleReferralRepository(connection.db)
  const campaignRepo = new DrizzleCampaignRepository(connection.db)
  const acquisitionRepo = new DrizzleAcquisitionRepository(connection.db)
  const benefitRepo = new DrizzleCourseBenefitRepository(connection.db)
  const reports = new AcquisitionReportsService(acquisitionRepo, campaignRepo, repo, benefitRepo)
  // A oferta do presente vem do catálogo direto (rede privada + token interno), como o cupom.
  const giftOffers = new GiftOfferCatalogHttpClient({
    baseUrl: env.CATALOG_BASE_URL,
    internalToken: env.CATALOG_INTERNAL_TOKEN,
    timeoutMs: env.S2S_TIMEOUT_MS,
  })
  const couponCatalog = new CampaignCouponCatalogHttpClient({
    baseUrl: env.CATALOG_BASE_URL,
    internalToken: env.CATALOG_INTERNAL_TOKEN,
    timeoutMs: env.S2S_TIMEOUT_MS,
  })
  const campaigns = new CampaignAdminService(
    campaignRepo,
    repo,
    env.FUNNEL_PUBLIC_URL,
    undefined,
    couponCatalog,
    giftOffers,
    reports,
  )

  // Todas as integrações via gateway (consumer HMAC `referrals`). Sem
  // credenciais (dev local) → no-op: leituras 502, envios "não saíram".
  const gatewayEnabled = Boolean(env.GATEWAY_URL && env.REFERRALS_HMAC_SECRET)
  const gateway = gatewayEnabled
    ? createReferralsGatewayClient({
        baseUrl: env.GATEWAY_URL!,
        hmacSecret: env.REFERRALS_HMAC_SECRET!,
        timeoutMs: env.S2S_TIMEOUT_MS,
      })
    : createNullReferralsGateway()
  if (!gatewayEnabled) logger.warn('referrals.gateway_disabled', {})
  // Sem o app adulto o presente adulto responde "indisponível"; o Kids segue normal.
  if (!env.COMMUNITY_URL) logger.warn('referrals.adult_gift_disabled', { missing: 'COMMUNITY_URL' })

  const ambassadorOffers = new AmbassadorOffersService(
    new DrizzleAmbassadorOfferRepository(connection.db),
    giftOffers,
    logger,
  )
  const redeem = new RedeemScholarshipService(
    repo,
    gateway,
    {
      kidsCommunityUrl: env.KIDS_COMMUNITY_URL,
      communityUrl: env.COMMUNITY_URL ?? null,
      giftOffers,
      leaseMs: env.REDEMPTION_LEASE_MS,
      campaigns: campaignRepo,
      benefits: benefitRepo,
      bonusAmounts: { monthly: env.BONUS_AMOUNT_CENTS, annual: env.BONUS_ANNUAL_AMOUNT_CENTS },
      acquisitions: acquisitionRepo,
      legacyBonusCents: env.BONUS_AMOUNT_CENTS,
      bonusWindowDays: env.BONUS_WINDOW_DAYS,
      ambassadorOffers,
    },
    logger,
  )
  const benefits = new CourseBenefitAdminService(benefitRepo, campaignRepo, gateway, giftOffers)
  const links = new ReferralLinkService(
    repo,
    campaignRepo,
    giftOffers,
    ambassadorOffers,
    couponCatalog,
    undefined,
    benefitRepo,
  )
  const invite = new CreateInviteService(
    repo,
    gateway,
    {
      funnelPublicUrl: env.FUNNEL_PUBLIC_URL,
      dailyLimit: env.INVITE_DAILY_LIMIT,
      adultGiftEnabled: Boolean(env.COMMUNITY_URL),
      ambassadorOffers,
    },
    logger,
  )
  const ambassadors = new AmbassadorAdminService(
    repo,
    gateway,
    { funnelPublicUrl: env.FUNNEL_PUBLIC_URL, adultGiftEnabled: Boolean(env.COMMUNITY_URL) },
    logger,
  )

  // ── Consumer do payments (conversões da bolsa → bônus do embaixador) ──────
  const consumerEnabled = Boolean(env.PAYMENTS_WEBHOOK_HMAC_SECRET)
  const catalog = new CatalogHttpClient({
    baseUrl: env.CATALOG_BASE_URL,
    timeoutMs: env.S2S_TIMEOUT_MS,
  })
  const bonusAmounts = { monthly: env.BONUS_AMOUNT_CENTS, annual: env.BONUS_ANNUAL_AMOUNT_CENTS }
  const bonusReconciliation = new BonusReconciliationService(
    new DrizzleBonusReconciliationRepository(connection.db),
    new BonusFinancialSourceClient({
      baseUrl: env.PAYMENTS_BASE_URL,
      internalToken: env.PAYMENTS_INTERNAL_TOKEN,
      hmacSecret: env.PAYMENTS_WEBHOOK_HMAC_SECRET,
    }),
    logger,
  )
  const maintenance = new AcquisitionMaintenanceService(
    acquisitionRepo,
    catalog,
    {
      defaults: {
        amounts: bonusAmounts,
        legacyCents: env.BONUS_AMOUNT_CENTS,
        windowDays: env.BONUS_WINDOW_DAYS,
      },
      // Presentes de antes de 25/11/2026 tinham acordo sem prazo (ver o serviço).
      repairWindowDays: LEGACY_GIFT_WINDOW_DAYS,
      legacyBefore: env.ORIGIN_LEGACY_BEFORE ? new Date(env.ORIGIN_LEGACY_BEFORE) : null,
      batchSize: 100,
      conversionOfferSlugs: env.CONVERSION_OFFER_SLUGS,
    },
    logger,
  )
  const recordConversion = new RecordConversionService(
    repo,
    acquisitionRepo,
    campaignRepo,
    new PaymentsHttpClient({
      baseUrl: env.PAYMENTS_BASE_URL,
      internalToken: env.PAYMENTS_INTERNAL_TOKEN,
      timeoutMs: env.S2S_TIMEOUT_MS,
    }),
    catalog,
    {
      conversionOfferSlugs: env.CONVERSION_OFFER_SLUGS,
      bonusAmountCents: env.BONUS_AMOUNT_CENTS,
      bonusAmounts,
      bonusWindowDays: env.BONUS_WINDOW_DAYS,
      matureHours: env.BONUS_MATURE_HOURS,
    },
    logger,
    // Antes de escolher o embaixador, os presentes da pessoa que ainda não viraram aquisição.
    maintenance,
    bonusReconciliation,
  )
  const sweep = new SweepConversionsService(
    repo,
    gateway,
    { funnelPublicUrl: env.FUNNEL_PUBLIC_URL, batchSize: 50 },
    logger,
    undefined,
    bonusReconciliation,
  )
  if (!consumerEnabled) logger.warn('referrals.payments_consumer_disabled', {})

  const processedWebhooks = new DrizzleProcessedWebhookStore(connection.db)

  const app = createServer({
    bonusAdminAuthority: new BonusAdminAuthorityClient({
      baseUrl: env.GATEWAY_URL,
      hmacSecret: env.REFERRALS_HMAC_SECRET,
    }),
    bonusReconciliation,
    benefits,
    logger,
    repo,
    redeem,
    invite,
    ambassadors,
    campaigns,
    ambassadorOffers,
    links,
    reports,
    funnelPublicUrl: env.FUNNEL_PUBLIC_URL,
    // As duas vitrines pessoais seguem a mesma tabela que familyBaseBonusCents.
    // Acordos, aquisições anteriores e campanhas continuam com as próprias condições.
    bonusAmountCents: FAMILY_REFERRAL_BONUS.monthly,
    bonusAnnualAmountCents: FAMILY_REFERRAL_BONUS.annual,
    bonusWindowDays: env.BONUS_WINDOW_DAYS,
    webhooks: {
      handle: recordConversion,
      processedWebhooks,
      webhookHmacSecret: env.PAYMENTS_WEBHOOK_HMAC_SECRET,
      requireSignature: env.NODE_ENV === 'production',
      webhookToleranceSeconds: env.WEBHOOK_TOLERANCE_SECONDS,
      webhookProcessingStaleMs: env.WEBHOOK_PROCESSING_STALE_MS,
    },
    requireAdminEnabled: env.REQUIRE_ADMIN,
    internalToken: env.INTERNAL_API_TOKEN,
    metricsToken: env.METRICS_TOKEN,
    maxRequestBodyBytes: env.MAX_REQUEST_BODY_BYTES,
    readiness: async () => {
      await connection.sql`select 1`
    },
  })

  // Sweep periódico: a maturação roda sob advisory xact-lock DENTRO do
  // repositório (uma réplica por ciclo); a notificação roda fora de transação
  // (S2S nunca em tx; a Idempotency-Key do messaging torna corrida inócua).
  // ⚠️ SEMPRE ligado (não depende do secret do consumer): conversões já
  // gravadas — inclusive as antecipadas pelo `mature-now` do admin — precisam
  // ser promovidas/avisadas mesmo com o webhook desligado/rotacionando.
  let sweepTimer: ReturnType<typeof setInterval> | null = null
  // Guarda de reentrância: um ciclo lento (messaging degradado × 50 envios)
  // pode passar do intervalo, e dois ciclos sobrepostos na MESMA réplica
  // reenviariam o lote inteiro (o dano só ficaria contido pela chave de
  // idempotência do messaging — proteção de terceiro, não nossa).
  let sweepRunning = false
  async function runSweepCycle(): Promise<void> {
    if (sweepRunning) {
      logger.warn('referrals.conversion_sweep_overlap_skipped', {})
      return
    }
    sweepRunning = true
    try {
      await sweep.mature()
      await sweep.notify()
    } catch (error) {
      logger.error('referrals.conversion_sweep_failed', { error: serializeError(error) })
    }
    try {
      // Aquisições: repara presentes sem aquisição e completa o slug das compras.
      await maintenance.repairGifts()
      await maintenance.fillOfferSlugs()
    } catch (error) {
      logger.error('referrals.acquisition_maintenance_failed', { error: serializeError(error) })
    }
    try {
      // Retenção do dedupe do consumer (padrão fiscal): 30 dias, muito acima
      // do lease + janela de re-entrega do outbox do payments (~63min até DEAD).
      // ⚠️ try PRÓPRIO: um soluço no sweep não pode cancelar a poda — sem ela a
      // tabela cresce com TODAS as vendas da empresa, e uma tabela grande é
      // justamente o que faz o sweep começar a falhar (laço que se alimenta).
      const cutoff = new Date(Date.now() - PROCESSED_WEBHOOK_RETENTION_DAYS * 24 * 3600_000)
      await processedWebhooks.pruneProcessedBefore(cutoff)
    } catch (error) {
      logger.error('referrals.webhook_prune_failed', { error: serializeError(error) })
    } finally {
      sweepRunning = false
    }
  }

  let server: ReturnType<typeof app.listen> | null = null

  return {
    logger,
    async start() {
      server = app.listen({ hostname: env.HOST, port: env.PORT })
      sweepTimer = setInterval(() => void runSweepCycle(), env.CONVERSION_SWEEP_INTERVAL_MS)
      // Não segura o loop de eventos: um teste que suba a app sem `stop()`
      // penduraria o `bun test` (armadilha conhecida do monorepo).
      sweepTimer.unref?.()
      void runSweepCycle()
      logger.info('app.started', { port: env.PORT, appEnv: env.APP_ENV ?? 'dev' })
    },
    async stop() {
      if (sweepTimer) clearInterval(sweepTimer)
      await server?.stop()
      await connection.close()
    },
  }
}

const PROCESSED_WEBHOOK_RETENTION_DAYS = 30
/** Prazo do acordo dos presentes anteriores a 25/11/2026 (o link pessoal não tinha prazo). */
const LEGACY_GIFT_WINDOW_DAYS = 3650

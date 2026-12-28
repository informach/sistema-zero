import { envelope, ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'
import { safeEqual } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import type { AcquisitionReportsService } from '../../application/acquisitions/acquisition-reports.service'
import type { AmbassadorOffersService } from '../../application/ambassador-offers/ambassador-offers.service'
import type { AmbassadorAdminService } from '../../application/ambassadors/ambassador-admin.service'
import type { CampaignAdminService } from '../../application/campaigns/campaign-admin.service'
import type { BonusReconciliationService } from '../../application/conversions/bonus-reconciliation.service'
import type { CourseBenefitAdminService } from '../../application/course-benefits/course-benefit-admin.service'
import type { CreateInviteService } from '../../application/invites/create-invite.service'
import type { ReferralLinkService } from '../../application/links/referral-link.service'
import type { RedeemScholarshipService } from '../../application/redeem-scholarship/redeem-scholarship.service'
import { AmbassadorOfferValidationError } from '../../domain/ambassador-offers'
import { BonusConflictError, BonusUnavailableError } from '../../domain/bonus-reconciliation'
import {
  CampaignAudienceLockedError,
  CampaignConflictError,
  CampaignGiftOfferLockedError,
  CampaignKindLockedError,
  CampaignRedirectTakenError,
  CampaignValidationError,
  GiftCatalogUnavailableError,
} from '../../domain/campaign'
import { CourseBenefitConversionError } from '../../domain/course-benefit'
import type { BonusAdminAuthoritySource } from '../../domain/current-bonus-admin-authority'
import type { ReferralRepository } from '../../domain/ports/referral-repository.port'
import { adminRoutes } from './admin.routes'
import { ambassadorOffersRoutes } from './ambassador-offers.routes'
import { campaignsRoutes } from './campaigns.routes'
import { courseBenefitsRoutes } from './course-benefits.routes'
import { internalRoutes } from './internal.routes'
import { meRoutes } from './me.routes'
import { memberGiftRoutes } from './member-gifts.routes'
import { originsRoutes } from './origins.routes'
import { type WebhooksRoutesDeps, webhooksRoutes } from './webhooks.routes'

export interface HttpDeps {
  bonusAdminAuthority?: BonusAdminAuthoritySource
  bonusReconciliation?: BonusReconciliationService
  logger: Logger
  repo: ReferralRepository
  redeem: RedeemScholarshipService
  invite: CreateInviteService
  ambassadors: AmbassadorAdminService
  campaigns?: CampaignAdminService
  benefits?: CourseBenefitAdminService
  /** Origem por aquisição (25/11/2026): listas, links e relatórios. */
  ambassadorOffers?: AmbassadorOffersService
  links?: ReferralLinkService
  reports?: AcquisitionReportsService
  funnelPublicUrl: string
  /** Snapshot da env BONUS_AMOUNT_CENTS — exposto na view "me" (copy nunca hardcoda). */
  bonusAmountCents: number
  bonusAnnualAmountCents?: number
  bonusWindowDays?: number
  /** Consumer do payments (ausente em teste/dev sem banco = rota fora). */
  webhooks?: Omit<WebhooksRoutesDeps, 'logger'>
  requireAdminEnabled?: boolean
  internalToken?: string
  /** Token do `/metrics` (header `x-metrics-token`/Bearer; obrigatório em prod). */
  metricsToken?: string
  /** Teto de corpo no nível do Bun.serve (413 automático). */
  maxRequestBodyBytes?: number
  /** Probe de readiness (select 1). */
  readiness: () => Promise<void>
}

/**
 * Borda HTTP do referrals: `/referrals/admin/*` e `/referrals/internal/*`
 * chegam VIA GATEWAY (JWT/RBAC e HMAC de borda lá; a prova de origem aqui é o
 * `x-internal-token`); `/webhooks/payments` chega DIRETO na rede privada
 * (consumer do fan-out do payments, HMAC do corpo cru).
 */
export function createServer(deps: HttpDeps) {
  return (
    new Elysia({
      serve: { maxRequestBodySize: deps.maxRequestBodyBytes ?? 64 * 1024 },
    })
      .onError(({ error, set, code }) => {
        if (error instanceof BonusConflictError) {
          set.status = 409
          return envelope('BONUS_CHANGED', error.message)
        }
        if (error instanceof BonusUnavailableError) {
          set.status = 503
          return envelope('BONUS_UNAVAILABLE', error.message)
        }
        if (code === 'NOT_FOUND') {
          set.status = 404
          return envelope('NOT_FOUND', 'Página não encontrada')
        }
        if (error instanceof CampaignConflictError) {
          set.status = 409
          return envelope('CAMPAIGN_CHANGED', error.message)
        }
        if (error instanceof CampaignAudienceLockedError) {
          set.status = 409
          return envelope('CAMPAIGN_AUDIENCE_LOCKED', error.message)
        }
        if (error instanceof CampaignGiftOfferLockedError) {
          set.status = 409
          return envelope('CAMPAIGN_GIFT_OFFER_LOCKED', error.message)
        }
        if (error instanceof CampaignKindLockedError) {
          set.status = 409
          return envelope('CAMPAIGN_KIND_LOCKED', error.message)
        }
        if (error instanceof CampaignRedirectTakenError) {
          set.status = 409
          return envelope('CAMPAIGN_REDIRECT_TAKEN', error.message)
        }
        if (error instanceof AmbassadorOfferValidationError) {
          set.status = 400
          return envelope('AMBASSADOR_OFFERS_INVALID', error.message)
        }
        if (error instanceof GiftCatalogUnavailableError) {
          set.status = 503
          return envelope('CATALOG_UNAVAILABLE', error.message)
        }
        if (error instanceof CampaignValidationError) {
          set.status = 400
          return envelope('CAMPAIGN_INVALID', error.message)
        }
        if (error instanceof CourseBenefitConversionError) {
          set.status = 409
          return envelope('COURSE_BENEFIT_CONFLICT', error.message)
        }
        if (error instanceof UnauthorizedError) {
          set.status = 401
          return envelope('UNAUTHORIZED', error.message)
        }
        if (error instanceof ForbiddenError) {
          set.status = 403
          return envelope('FORBIDDEN', error.message)
        }
        if (code === 'VALIDATION') {
          // Envelope FIXO: nunca ecoar o input recebido nem vazar a forma do schema.
          set.status = 400
          return envelope('VALIDATION_ERROR', 'Requisição inválida')
        }
        if (set.status === 200 || set.status === undefined) set.status = 500
        if (set.status === 500) {
          deps.logger.error('unhandled.error', { error: serializeError(error) })
          return envelope('INTERNAL_ERROR', 'Erro interno')
        }
        return undefined
      })
      .use(
        deps.benefits && deps.reports
          ? courseBenefitsRoutes({
              benefits: deps.benefits,
              reports: deps.reports,
              internalToken: deps.internalToken,
              requireAdminEnabled: deps.requireAdminEnabled ?? true,
            })
          : new Elysia(),
      )
      .use(
        adminRoutes({
          bonusAdminAuthority: deps.bonusAdminAuthority,
          bonusReconciliation: deps.bonusReconciliation,
          ambassadors: deps.ambassadors,
          repo: deps.repo,
          requireAdminEnabled: deps.requireAdminEnabled ?? true,
          internalToken: deps.internalToken,
          reports: deps.reports,
        }),
      )
      .use(
        deps.ambassadorOffers
          ? ambassadorOffersRoutes({
              offers: deps.ambassadorOffers,
              ...(deps.reports
                ? { counts: deps.reports.ambassadorOfferCounts.bind(deps.reports) }
                : {}),
              requireAdminEnabled: deps.requireAdminEnabled ?? true,
              internalToken: deps.internalToken,
            })
          : new Elysia(),
      )
      .use(
        deps.reports
          ? originsRoutes({
              reports: deps.reports,
              requireAdminEnabled: deps.requireAdminEnabled ?? true,
              internalToken: deps.internalToken,
            })
          : new Elysia(),
      )
      .use(
        deps.campaigns
          ? campaignsRoutes({
              campaigns: deps.campaigns,
              requireAdminEnabled: deps.requireAdminEnabled ?? true,
              internalToken: deps.internalToken,
            })
          : new Elysia(),
      )
      .use(
        internalRoutes({
          bonusReconciliation: deps.bonusReconciliation,
          benefits: deps.benefits?.repo,
          repo: deps.repo,
          redeem: deps.redeem,
          invite: deps.invite,
          funnelPublicUrl: deps.funnelPublicUrl,
          campaigns: deps.campaigns,
          ambassadors: deps.ambassadors,
          bonusAmountCents: deps.bonusAmountCents,
          bonusAnnualAmountCents: deps.bonusAnnualAmountCents,
          bonusWindowDays: deps.bonusWindowDays,
          internalToken: deps.internalToken,
          links: deps.links,
          ambassadorOffers: deps.ambassadorOffers,
          reports: deps.reports,
        }),
      )
      .use(
        meRoutes({
          ambassadors: deps.ambassadors,
          repo: deps.repo,
          bonusAmountCents: deps.bonusAmountCents,
          bonusAnnualAmountCents: deps.bonusAnnualAmountCents,
          bonusWindowDays: deps.bonusWindowDays,
          internalToken: deps.internalToken,
        }),
      )
      .use(
        memberGiftRoutes({
          benefits: deps.benefits?.repo,
          repo: deps.repo,
          redeem: deps.redeem,
          campaigns: deps.campaigns,
          internalToken: deps.internalToken,
        }),
      )
      .use(deps.webhooks ? webhooksRoutes({ ...deps.webhooks, logger: deps.logger }) : new Elysia())
      .get('/healthz', () => ({ status: 'ok' }))
      .get('/readyz', async ({ set }) => {
        try {
          await deps.readiness()
          return { status: 'ready' }
        } catch {
          set.status = 503
          return { status: 'unavailable' }
        }
      })
      // Contagem de resgates por status p/ monitoramento (alerte em failed > 0).
      .get('/metrics', async ({ headers, set }) => {
        if (deps.metricsToken) {
          const auth = headers.authorization
          const bearer = auth?.startsWith('Bearer ') ? auth.slice('Bearer '.length) : undefined
          const provided = headers['x-metrics-token'] ?? bearer
          if (!provided || !safeEqual(provided, deps.metricsToken)) {
            set.status = 401
            return envelope('UNAUTHORIZED', 'Token de métricas inválido')
          }
        }
        return { redemptionsByStatus: await deps.repo.countRedemptionsByStatus() }
      })
  )
}

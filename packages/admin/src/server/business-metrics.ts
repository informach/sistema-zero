import 'server-only'
import {
  type BusinessStats,
  businessStatsSchema,
  type CampaignConversion,
  campaignConversionSchema,
  metricsExclusionListSchema,
  metricsExclusionViewSchema,
} from '@sistemazero/core/business-metrics'
import { FAMILY_PLAN_PRODUCT_SKUS } from '@sistemazero/core/family-tier'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { OfferListItem, Paginated, ProductView } from '@/lib/types'
import { adminSignedFetch } from './admin-hmac'
import { listOffers, listProducts } from './catalog'
import { type GatewayResponse, gatewayFetch } from './gateway'
import { batchGetUsers } from './users'

const UUID = new RegExp(IDENTITY_UUID_PATTERN)
const OFF_CONTRACT = (what: string) => ({
  status: 502,
  body: { error: { code: 'UPSTREAM_CONTRACT', message: `${what} veio fora do contrato.` } },
})

async function project(
  response: Promise<GatewayResponse<unknown>>,
  schema: z.ZodType,
  what: string,
): Promise<GatewayResponse<unknown>> {
  const result = await response
  if (result.status >= 400) return result
  const parsed = schema.safeParse(result.body)
  return parsed.success ? { status: result.status, body: parsed.data } : OFF_CONTRACT(what)
}

// ── Contas de teste (Lote 12) ──────────────────────────────────────────────────────────────

export function listMetricsExclusions() {
  return project(
    gatewayFetch('/payments/admin/metrics-exclusions'),
    metricsExclusionListSchema,
    'A lista de contas de teste',
  )
}

export function markMetricsExclusion(body: unknown) {
  return project(
    gatewayFetch('/payments/admin/metrics-exclusions', { method: 'POST', body }),
    metricsExclusionViewSchema,
    'A conta de teste',
  )
}

export function unmarkMetricsExclusion(id: string) {
  if (!UUID.test(id))
    return Promise.resolve({
      status: 404,
      body: { error: { code: 'NOT_FOUND', message: 'Não encontrado.' } },
    })
  return project(
    gatewayFetch(`/payments/admin/metrics-exclusions/${id}`, { method: 'DELETE' }),
    z.object({ removed: z.literal(true) }).strict(),
    'A resposta',
  )
}

// ── Leitura de negócio ─────────────────────────────────────────────────────────────────────

export interface OfferName {
  id: string
  name: string
  productName: string | null
  billingIntervalMonths: number | null
}

export interface BusinessReport {
  stats: BusinessStats
  offers: OfferName[]
  /**
   * O catálogo não respondeu: sem os nomes das ofertas e sem saber quais são do plano pago à
   * vista (elas aparecem como avulso). A tela avisa.
   */
  catalogPartial: boolean
}

async function allPages<T>(
  load: (offset: number) => Promise<GatewayResponse<Paginated<T>>>,
): Promise<T[] | null> {
  const items: T[] = []
  for (let page = 0; page < 10; page += 1) {
    const response = await load(page * 100)
    if (response.status >= 400 || !Array.isArray(response.body?.items)) return null
    items.push(...response.body.items)
    if (response.body.items.length < 100 || items.length >= response.body.total) return items
  }
  return items
}

/**
 * A leitura de negócio do Payments com os nomes das ofertas do catálogo. As ofertas pagas à vista
 * dos produtos do plano da família (sem periodicidade) entram como planos de 12 meses (o valor ÷ 12
 * por mês). Sem o catálogo, a leitura sai do mesmo jeito, só sem nomes e sem o pago à vista.
 */
export async function getBusinessReport(input: {
  from: Date
  to: Date
}): Promise<GatewayResponse<BusinessReport | unknown>> {
  const [products, offers] = await Promise.all([
    allPages<ProductView>((offset) => listProducts({ limit: 100, offset })),
    allPages<OfferListItem>((offset) => listOffers({ limit: 100, offset })),
  ])
  const catalogPartial = products === null || offers === null
  const familyProducts = new Set(
    (products ?? [])
      .filter((product) => (FAMILY_PLAN_PRODUCT_SKUS as readonly string[]).includes(product.sku))
      .map((product) => product.id),
  )
  const prepaidOfferIds = (offers ?? [])
    .filter((offer) => familyProducts.has(offer.productId) && offer.billingIntervalMonths === null)
    .map((offer) => offer.id)
  const stats = await project(
    gatewayFetch('/payments/admin/stats/business', {
      query: {
        from: input.from.toISOString(),
        to: input.to.toISOString(),
        ...(prepaidOfferIds.length ? { prepaidOfferIds: prepaidOfferIds.join(',') } : {}),
      },
    }),
    businessStatsSchema,
    'A leitura de negócio',
  )
  if (stats.status >= 400) return stats
  return {
    status: 200,
    body: {
      stats: stats.body as BusinessStats,
      offers: (offers ?? []).map((offer) => ({
        id: offer.id,
        name: offer.name,
        productName: offer.productName,
        billingIntervalMonths: offer.billingIntervalMonths,
      })),
      catalogPartial,
    } satisfies BusinessReport,
  }
}

/**
 * Visitas e compras por origem, do funil, pela chamada assinada do BFF (`admin-bff`). Quem chama
 * esta função já conferiu a sessão da equipe. Os e-mails das contas de teste vão junto para as
 * compras deles não contarem.
 */
export async function getCampaignConversion(input: {
  from: Date
  to: Date
}): Promise<GatewayResponse<CampaignConversion | unknown>> {
  // Sem a lista das contas de teste, a leitura não sai: as compras delas contariam como reais.
  const exclusions = await listMetricsExclusions()
  if (exclusions.status >= 400)
    return {
      status: 503,
      body: {
        error: {
          code: 'EXCLUSIONS_UNAVAILABLE',
          message: 'Não conseguimos conferir as contas de teste agora. Tente de novo.',
        },
      },
    }
  const rows = (
    exclusions.body as { exclusions: { email: string | null; accountUserId: string | null }[] }
  ).exclusions
  const emails = new Set(rows.flatMap((row) => (row.email ? [row.email.toLowerCase()] : [])))
  // A marcada só pela conta vira o e-mail da conta (o funil conhece as compras pelo e-mail).
  const accountOnly = [
    ...new Set(rows.flatMap((row) => (!row.email && row.accountUserId ? [row.accountUserId] : []))),
  ]
  for (let start = 0; start < accountOnly.length; start += 100) {
    const batch = await batchGetUsers(accountOnly.slice(start, start + 100))
    if (batch.status >= 400 || !Array.isArray(batch.body?.users))
      return {
        status: 503,
        body: {
          error: {
            code: 'EXCLUSIONS_UNAVAILABLE',
            message: 'Não conseguimos conferir as contas de teste agora. Tente de novo.',
          },
        },
      }
    for (const user of batch.body.users) if (user.email) emails.add(user.email.toLowerCase())
  }
  // Mais e-mails do que o funil aceita: recusa em vez de deixar contas de teste contando.
  if (emails.size > 500)
    return {
      status: 503,
      body: {
        error: {
          code: 'EXCLUSIONS_TOO_MANY',
          message: 'Há contas de teste demais para esta leitura. Fale com a equipe técnica.',
        },
      },
    }
  return project(
    adminSignedFetch('/funnel/internal/campaign-conversion', {
      body: {
        from: input.from.toISOString(),
        to: input.to.toISOString(),
        excludeEmails: [...emails],
      },
    }),
    campaignConversionSchema,
    'A leitura das visitas',
  )
}

import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { BusinessMetricsService } from '../../../application/business-metrics/business-metrics.service'
import { requireAdmin, requireAdminWrite, requireTeaching } from '../admin-auth'

export interface BusinessMetricsRoutesDeps {
  businessMetrics: BusinessMetricsService
  requireAdminEnabled: boolean
  internalToken?: string
}

const IdParam = z.object({ id: z.uuid() })
const StatsQuery = z
  .object({
    from: z.string().datetime().optional(),
    to: z.string().datetime().optional(),
    /** Ofertas do plano familiar pago à vista (o equivalente mensal é o valor ÷ 12). */
    prepaidOfferIds: z.string().max(4_000).optional(),
  })
  .strict()

function decoded(value: string | undefined): string {
  if (!value) return ''
  try {
    return decodeURIComponent(value).trim()
  } catch {
    return value.trim()
  }
}

/** Quem marca: a sessão própria da administração (nunca o atendimento em nome de outra pessoa). */
function writer(headers: Record<string, string | undefined>) {
  if (headers['x-auth-impersonator-id'])
    throw new ForbiddenError('Entre com a própria conta da equipe para marcar contas de teste.')
  const userId = headers['x-auth-user-id']?.trim()
  const name = decoded(headers['x-auth-user-name']).slice(0, 120)
  if (!userId || !name) throw new UnauthorizedError('Entre novamente com sua conta da equipe.')
  return { userId, name }
}

/**
 * Leituras de negócio e contas de teste (melhoria do admin, Lote 12). A equipe lê; marcar e
 * desmarcar conta de teste é da administração.
 */
export function businessMetricsRoutes(deps: BusinessMetricsRoutesDeps) {
  return (
    new Elysia({ prefix: '/payments/admin' })
      .get('/metrics-exclusions', ({ headers }) => {
        requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
        return deps.businessMetrics.exclusions()
      })
      // O professor (Lote 16) lê só os ids das contas de teste, sem e-mail nem motivo.
      .get('/metrics-exclusions/account-ids', ({ headers }) => {
        requireTeaching(headers, deps.requireAdminEnabled, deps.internalToken)
        return deps.businessMetrics.exclusionAccountIds()
      })
      .post('/metrics-exclusions', ({ headers, body, set }) => {
        requireAdminWrite(headers, deps.requireAdminEnabled, deps.internalToken)
        set.status = 201
        return deps.businessMetrics.markExclusion(writer(headers), body)
      })
      .delete(
        '/metrics-exclusions/:id',
        ({ headers, params }) => {
          requireAdminWrite(headers, deps.requireAdminEnabled, deps.internalToken)
          return deps.businessMetrics.unmarkExclusion(writer(headers).userId, params.id)
        },
        { params: IdParam },
      )
      .get(
        '/stats/business',
        ({ headers, query }) => {
          requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
          const to = query.to ? new Date(query.to) : new Date()
          const from = query.from ? new Date(query.from) : new Date(to.getTime() - 30 * 86_400_000)
          const prepaidOfferIds = (query.prepaidOfferIds ?? '')
            .split(',')
            .map((id) => id.trim())
            .filter((id) => /^[A-Za-z0-9_.:-]{1,120}$/.test(id))
            .slice(0, 50)
          return deps.businessMetrics.stats({ from, to, prepaidOfferIds })
        },
        { query: StatsQuery },
      )
  )
}

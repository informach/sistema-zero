import { envelope, ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import {
  BonusLegacyReviewCommandSchema,
  BonusPaymentCommandSchema,
  BonusSettlementCommandSchema,
} from '@sistemazero/core/referrals/bonus-reconciliation'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { AcquisitionReportsService } from '../../application/acquisitions/acquisition-reports.service'
import type { AmbassadorAdminService } from '../../application/ambassadors/ambassador-admin.service'
import type { BonusReconciliationService } from '../../application/conversions/bonus-reconciliation.service'
import { BonusUnavailableError } from '../../domain/bonus-reconciliation'
import { EMAIL_PATTERN } from '../../domain/codes'
import type {
  BonusAdminAuthoritySource,
  BonusAdminOperation,
} from '../../domain/current-bonus-admin-authority'
import type {
  ConversionListItem,
  ConversionRecord,
  RedemptionRecord,
  ReferralRepository,
} from '../../domain/ports/referral-repository.port'
import { CONVERSION_STATUSES } from '../../domain/ports/referral-repository.port'
import { assertInternalCaller, canSeeRevenue, requireAdmin, revenueFor } from './auth'

// String (não RegExp.source): o `pattern` do TypeBox compila SEM flags — um /i
// perdido rejeitaria uuid maiúsculo com 422.
const audienceQuery = t.Optional(t.Union([t.Literal('kids'), t.Literal('adult')]))
const UUID_PATTERN = '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'

export interface AdminRoutesDeps {
  bonusAdminAuthority?: BonusAdminAuthoritySource
  bonusReconciliation?: BonusReconciliationService
  ambassadors: AmbassadorAdminService
  repo: ReferralRepository
  requireAdminEnabled: boolean
  internalToken?: string
  /** Resultados por origem de cada embaixador da página (25/11/2026). */
  reports?: AcquisitionReportsService
}

/** Resgates no detalhe do embaixador (e-mail COMPLETO — visão admin). */
function toRedemptionView(r: RedemptionRecord, conversion?: ConversionRecord) {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    audience: r.audience,
    status: r.status,
    failedReason: r.failedReason,
    lastError: r.lastError,
    attemptCount: r.attemptCount,
    createdAt: r.createdAt.toISOString(),
    completedAt: r.completedAt?.toISOString() ?? null,
    // Etapa do bolsista: ficou só no Desafio (null) ou assinou a Comunidade.
    conversion: conversion
      ? {
          status: conversion.status,
          bonusCents: conversion.bonusCents,
          subscribedAt: conversion.paidAt.toISOString(),
        }
      : null,
  }
}

/** bigint não é JSON — `amountCents` viaja como string (mesma régua do payments). */
function toConversionView(c: ConversionListItem) {
  return {
    id: c.id,
    status: c.status,
    offerSlug: c.offerSlug,
    amountCents: c.amountCents.toString(),
    bonusCents: c.bonusCents,
    subscribedAt: c.paidAt.toISOString(),
    maturesAt: c.maturesAt.toISOString(),
    eligibleAt: c.eligibleAt?.toISOString() ?? null,
    paidMarkedAt: c.paidMarkedAt?.toISOString() ?? null,
    paidMarkedBy: c.paidMarkedBy,
    note: c.note,
    ambassadorId: c.ambassadorId,
    ambassadorName: c.ambassadorName,
    ambassadorEmail: c.ambassadorEmail,
    ambassadorPixKey: c.ambassadorPixKey,
    redemptionName: c.redemptionName,
    redemptionEmail: c.redemptionEmail,
  }
}

/**
 * Rotas admin (`/referrals/admin/*`) — o RBAC real é do gateway (JWT + roles:
 * leitura staff+, escrita admin+); aqui `requireAdmin` (X-Auth-User-*) +
 * `x-internal-token` (prova de origem), espelhando fiscal/members.
 */
export function adminRoutes(deps: AdminRoutesDeps) {
  const guard = (headers: Record<string, string | undefined>, write = false) => {
    assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    requireAdmin(headers, deps.requireAdminEnabled, { write })
  }
  const financialGuard = async (
    headers: Record<string, string | undefined>,
    id: string,
    kind: BonusAdminOperation,
    body: unknown,
  ) => {
    if (!deps.internalToken) throw new BonusUnavailableError()
    assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    requireAdmin(headers, true, { write: true })
    if (
      headers['x-auth-account-id'] ||
      headers['x-auth-profile-id'] ||
      headers['x-auth-impersonator-id'] ||
      headers['x-auth-context'] === 'parent' ||
      headers['x-auth-context'] === 'study'
    )
      throw new ForbiddenError('Sessão regular necessária')
    const actorId = headers['x-auth-user-id']?.toLowerCase()
    if (!actorId || !new RegExp(UUID_PATTERN).test(actorId))
      throw new UnauthorizedError('Identidade do operador necessária')
    const sessionId = headers[REGULAR_SESSION_HEADER],
      sessionExpiresAt = headers[SESSION_EXPIRATION_HEADER]
    if (
      !sessionId ||
      !new RegExp(UUID_PATTERN).test(sessionId) ||
      !sessionExpiresAt ||
      !Number.isFinite(Date.parse(sessionExpiresAt))
    )
      throw new UnauthorizedError('Sessão regular necessária')
    if (!deps.bonusReconciliation || !deps.bonusAdminAuthority) throw new BonusUnavailableError()
    const authority = await deps.bonusAdminAuthority.capture(
      { userId: actorId, sessionId, sessionExpiresAt },
      id,
      kind,
      body,
    )
    return { actorId, bonus: deps.bonusReconciliation, authority }
  }

  return (
    new Elysia({ prefix: '/referrals/admin' })
      // Auth ANTES da validação de schema (transform roda antes do validate) —
      // corpo malformado de chamador sem token não pode vazar a forma da rota.
      .onTransform(({ headers, request }) => {
        const method = request.method.toUpperCase()
        // Fail-closed: tudo que não é leitura exige role de ESCRITA — um verbo
        // novo (PUT/DELETE) nasce protegido em vez de cair na régua de leitura.
        guard(headers, method !== 'GET' && method !== 'HEAD')
      })
      .post(
        '/ambassadors',
        async ({ body, headers, set }) => {
          guard(headers, true)
          const result = await deps.ambassadors.create({
            name: body.name,
            email: body.email,
          })
          if (result.kind !== 'created') {
            // `account_exists` é inalcançável sem accountUserId (a UNIQUE
            // parcial ignora NULL) — tratado junto por exaustão do union.
            set.status = 409
            return envelope('AMBASSADOR_EMAIL_EXISTS', 'Já existe embaixador com esse e-mail')
          }
          set.status = 201
          return { ambassador: result.ambassador, emailSent: result.emailSent }
        },
        {
          body: t.Object({
            name: t.String({ minLength: 2, maxLength: 120 }),
            email: t.String({ pattern: EMAIL_PATTERN, maxLength: 254 }),
          }),
        },
      )
      .get(
        '/ambassadors',
        async ({ query, headers }) => {
          guard(headers)
          const { items, total } = await deps.ambassadors.list({
            audience: query.audience,
            q: query.q,
            limit: Math.min(query.limit ?? 25, 100),
            offset: query.offset ?? 0,
          })
          // Os números da comunidade da lista (o embaixador tem código nos dois públicos).
          const results = await deps.reports?.ambassadorResults(
            items.map((i) => i.id),
            query.audience,
          )
          const revenue = canSeeRevenue(headers)
          return {
            items: items.map((i) =>
              revenueFor(
                {
                  ...i,
                  ...(results?.get(i.id) ? { results: results.get(i.id) } : {}),
                  linkEmailSentAt: i.linkEmailSentAt?.toISOString() ?? null,
                  createdAt: i.createdAt.toISOString(),
                },
                revenue,
              ),
            ),
            total,
          }
        },
        {
          query: t.Object({
            audience: audienceQuery,
            q: t.Optional(t.String({ maxLength: 200 })),
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
            offset: t.Optional(t.Numeric({ minimum: 0 })),
          }),
        },
      )
      .get(
        '/ambassadors/:id',
        async ({ params, query, headers, set }) => {
          guard(headers)
          const detail = await deps.ambassadors.detail(params.id, query.audience)
          if (!detail) {
            set.status = 404
            return envelope('AMBASSADOR_NOT_FOUND', 'Embaixador não encontrado')
          }
          return {
            ambassador: detail.ambassador,
            redemptions: detail.redemptions.map((r) =>
              toRedemptionView(r, detail.conversionByRedemption.get(r.id)),
            ),
          }
        },
        {
          params: t.Object({ id: t.String({ pattern: UUID_PATTERN }) }),
          query: t.Object({ audience: audienceQuery }),
        },
      )
      // ── Bônus (conversões bolsista → assinatura; Pix MANUAL controlado aqui) ──
      .get(
        '/conversions',
        async ({ query, headers }) => {
          guard(headers)
          const { items, total } = await deps.repo.listConversions({
            audience: query.audience,
            status: query.status,
            limit: Math.min(query.limit ?? 25, 100),
            offset: query.offset ?? 0,
          })
          const views = await deps.bonusReconciliation?.views(items.map((i) => i.id))
          return {
            items: items.map((item) => ({
              ...toConversionView(item),
              reconciliation: views?.get(item.id) ?? null,
            })),
            total,
          }
        },
        {
          query: t.Object({
            audience: audienceQuery,
            status: t.Optional(t.Union(CONVERSION_STATUSES.map((s) => t.Literal(s)))),
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
            offset: t.Optional(t.Numeric({ minimum: 0 })),
          }),
        },
      )
      .post(
        '/conversions/:id/mark-paid',
        async ({ params, body, headers, set }) => {
          const command = BonusPaymentCommandSchema.safeParse(body)
          if (!command.success) {
            set.status = 400
            return envelope('VALIDATION_ERROR', 'Requisição inválida')
          }
          const { actorId, bonus, authority } = await financialGuard(
            headers,
            params.id,
            'payment',
            command.data,
          )
          return {
            ok: true,
            reconciliation: await bonus.act(
              params.id,
              { kind: 'payment', actorId, command: command.data },
              authority,
            ),
          }
        },
        {
          params: t.Object({ id: t.String({ pattern: UUID_PATTERN }) }),
          body: t.Unknown(),
        },
      )
      .get(
        '/conversions/:id/reconciliation',
        async ({ params, headers }) => {
          const { bonus, authority } = await financialGuard(headers, params.id, 'read', {})
          const [views, history] = await Promise.all([
            bonus.views([params.id]),
            bonus.history(params.id),
          ])
          const latest = history.findLast((e) => e.data.kind === 'source')
          authority.assertCurrent()
          return {
            reconciliation: views.get(params.id) ?? null,
            unresolvedRefundIds:
              latest?.data.kind === 'source'
                ? latest.data.fact.partialRefunds
                    .filter(
                      (r) =>
                        r.state === 'SUCCEEDED' && r.attribution?.qualification !== 'qualified',
                    )
                    .map((r) => r.id)
                : [],
            entries: history.map((e) => ({
              sequence: e.sequence,
              createdAt: e.createdAt.toISOString(),
              ...(e.data.kind === 'source'
                ? { kind: 'source', paymentVersion: e.data.fact.version, state: e.data.fact.status }
                : e.data),
            })),
          }
        },
        { params: t.Object({ id: t.String({ pattern: UUID_PATTERN }) }) },
      )
      .post(
        '/conversions/:id/reconciliation/refresh',
        async ({ params, headers }) => {
          const { bonus, authority } = await financialGuard(headers, params.id, 'refresh', {})
          return { reconciliation: await bonus.refresh(params.id, authority) }
        },
        { params: t.Object({ id: t.String({ pattern: UUID_PATTERN }) }), body: t.Object({}) },
      )
      .post(
        '/conversions/:id/reconciliation/settle',
        async ({ params, body, headers, set }) => {
          const command = BonusSettlementCommandSchema.safeParse(body)
          if (!command.success) {
            set.status = 400
            return envelope('VALIDATION_ERROR', 'Requisição inválida')
          }
          const { actorId, bonus, authority } = await financialGuard(
            headers,
            params.id,
            'settlement',
            command.data,
          )
          return {
            reconciliation: await bonus.act(
              params.id,
              { kind: 'settlement', actorId, command: command.data },
              authority,
            ),
          }
        },
        { params: t.Object({ id: t.String({ pattern: UUID_PATTERN }) }), body: t.Unknown() },
      )
      .post(
        '/conversions/:id/reconciliation/review',
        async ({ params, body, headers, set }) => {
          const command = BonusLegacyReviewCommandSchema.safeParse(body)
          if (!command.success) {
            set.status = 400
            return envelope('VALIDATION_ERROR', 'Requisição inválida')
          }
          const { actorId, bonus, authority } = await financialGuard(
            headers,
            params.id,
            'legacy_review',
            command.data,
          )
          return {
            reconciliation: await bonus.act(
              params.id,
              { kind: 'legacy_review', actorId, command: command.data },
              authority,
            ),
          }
        },
        { params: t.Object({ id: t.String({ pattern: UUID_PATTERN }) }), body: t.Unknown() },
      )
      .post(
        // Ferramenta de STAGING/e2e: antecipa a garantia de uma conversão pending
        // (o sweep promove e dispara o e-mail no próximo ciclo/execução).
        '/conversions/:id/mature-now',
        async ({ params, headers, set }) => {
          guard(headers, true)
          const ok = await deps.repo.setConversionMaturesNow(params.id)
          if (!ok) {
            set.status = 409
            return envelope('CONVERSION_NOT_PENDING', 'Só conversões pendentes podem antecipar')
          }
          return { ok: true }
        },
        { params: t.Object({ id: t.String({ pattern: UUID_PATTERN }) }) },
      )
      .post(
        '/ambassadors/:id/resend-link',
        async ({ params, headers, set }) => {
          guard(headers, true)
          const result = await deps.ambassadors.resendLink(params.id)
          if (!result) {
            set.status = 404
            return envelope('AMBASSADOR_NOT_FOUND', 'Embaixador não encontrado')
          }
          return { sent: result.kind === 'sent' }
        },
        { params: t.Object({ id: t.String({ pattern: UUID_PATTERN }) }) },
      )
      .patch(
        '/ambassadors/:id',
        async ({ params, body, headers, set }) => {
          guard(headers, true)
          const updated = await deps.ambassadors.patch(params.id, {
            status: body.status,
            rotateToken: body.rotateToken,
          })
          if (!updated) {
            set.status = 404
            return envelope('AMBASSADOR_NOT_FOUND', 'Embaixador não encontrado')
          }
          return { ambassador: updated }
        },
        {
          params: t.Object({ id: t.String({ pattern: UUID_PATTERN }) }),
          body: t.Object({
            status: t.Optional(t.Union([t.Literal('active'), t.Literal('disabled')])),
            rotateToken: t.Optional(t.Boolean()),
          }),
        },
      )
  )
}

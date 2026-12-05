import {
  RecurringAmountReviewListQuerySchema,
  RecurringAmountTeamResolutionRequestSchema,
} from '@sistemazero/core/commerce/family-order'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { RecurringAmountReviewService } from '../../../application/subscription/recurring-amount-review.service'
import { ValidationError } from '../../../domain/shared/errors'
import {
  type RecurringReviewAuthoritySource,
  RecurringReviewAuthorityUnavailableError,
  type RecurringReviewKind,
} from '../../../domain/subscription/current-recurring-review-authority'
import { decodeRecurringReviewCursor } from '../../../domain/subscription/recurring-review-cursor'
import { requireAdmin, requireAdminWrite } from '../admin-auth'

/**
 * A fila da equipe para a mensalidade da família em revisão (`/payments/admin/recurring-amount-review`).
 * Ler: equipe (`requireAdmin`); fechar: só a própria conta administrativa (`requireAdminWrite`,
 * sem acesso assistido), com o ator do `x-auth-user-id` (nunca do corpo).
 */
export function recurringAmountReviewRoutes(deps: {
  requireAdminEnabled: boolean
  internalToken?: string
  review: RecurringAmountReviewService
  authority?: RecurringReviewAuthoritySource
}) {
  const authorize = async (
    headers: Record<string, string | undefined>,
    id: string | null,
    kind: RecurringReviewKind,
    body: unknown,
  ) => {
    if (kind === 'resolve') requireAdminWrite(headers, deps.requireAdminEnabled, deps.internalToken)
    else requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
    if (
      headers['x-auth-impersonator-id'] ||
      headers['x-auth-impersonation-mode'] ||
      headers['x-auth-account-id'] ||
      headers['x-auth-profile-id'] ||
      headers['x-auth-context'] === 'parent' ||
      headers['x-auth-context'] === 'study'
    )
      throw new ForbiddenError('Use a própria sessão regular para esta revisão.')
    const userId = headers['x-auth-user-id']?.trim().toLowerCase(),
      sessionId = headers[REGULAR_SESSION_HEADER],
      sessionExpiresAt = headers[SESSION_EXPIRATION_HEADER]
    if (
      !userId ||
      !z.uuid().safeParse(userId).success ||
      !sessionId ||
      !z.uuid().safeParse(sessionId).success ||
      !sessionExpiresAt
    )
      throw new UnauthorizedError('Sessão regular necessária.')
    if (!deps.internalToken || !deps.authority) throw new RecurringReviewAuthorityUnavailableError()
    return deps.authority.capture({ userId, sessionId, sessionExpiresAt }, id, kind, body)
  }
  return new Elysia({ prefix: '/payments/admin' })
    .onTransform(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get('/recurring-amount-review', async ({ headers, request, query }) => {
      const params = new URL(request.url).searchParams
      let duplicated = false
      params.forEach((_value, key) => {
        if (params.getAll(key).length > 1) duplicated = true
      })
      if (duplicated) throw new ValidationError('Consulta de revisão inválida.')
      const parsed = RecurringAmountReviewListQuerySchema.safeParse(query)
      if (!parsed.success) throw new ValidationError('Consulta de revisão inválida.')
      decodeRecurringReviewCursor(parsed.data.cursor)
      return deps.review.list(await authorize(headers, null, 'list', parsed.data), parsed.data)
    })
    .get('/recurring-amount-review/:id', async ({ headers, params }) => {
      if (!z.uuid().safeParse(params.id).success) throw new ValidationError('Assinatura inválida.')
      return deps.review.detail(params.id, await authorize(headers, params.id, 'detail', {}))
    })
    .post('/recurring-amount-review/:id/resolve', async ({ headers, params, body }) => {
      const input = RecurringAmountTeamResolutionRequestSchema.safeParse(body)
      if (!input.success || !z.uuid().safeParse(params.id).success)
        throw new ValidationError('Resolução inválida.')
      const current = await authorize(headers, params.id, 'resolve', input.data)
      return deps.review.resolve(current.actorId, params.id, input.data, current)
    })
}

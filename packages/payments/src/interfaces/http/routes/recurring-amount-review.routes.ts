import { RecurringAmountTeamResolutionRequestSchema } from '@sistemazero/core/commerce/family-order'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { RecurringAmountReviewService } from '../../../application/subscription/recurring-amount-review.service'
import { ValidationError } from '../../../domain/shared/errors'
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
}) {
  return new Elysia({ prefix: '/payments/admin' })
    .onAfterHandle(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get('/recurring-amount-review', ({ headers }) => {
      requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
      return deps.review.list()
    })
    .get('/recurring-amount-review/:id', ({ headers, params }) => {
      requireAdmin(headers, deps.requireAdminEnabled, deps.internalToken)
      if (!z.uuid().safeParse(params.id).success) throw new ValidationError('Assinatura inválida.')
      return deps.review.detail(params.id)
    })
    .post('/recurring-amount-review/:id/resolve', ({ headers, params, body }) => {
      requireAdminWrite(headers, deps.requireAdminEnabled, deps.internalToken)
      if (headers['x-auth-impersonator-id'] || headers['x-auth-account-id'])
        throw new ForbiddenError('Use a própria conta administrativa para fechar a revisão.')
      const actorId = headers['x-auth-user-id']?.trim()
      if (!actorId || !z.uuid().safeParse(actorId).success)
        throw new UnauthorizedError('Autenticação necessária')
      const input = RecurringAmountTeamResolutionRequestSchema.safeParse(body)
      if (!input.success || !z.uuid().safeParse(params.id).success)
        throw new ValidationError('Resolução inválida.')
      return deps.review.resolve(actorId, params.id, input.data)
    })
}

import { Elysia } from 'elysia'
import type { CreationCleanupService } from '../../../application/admin/creation-cleanup/creation-cleanup.service'
import { assertInternalCaller } from '../auth'
import {
  CreationCleanupClaimBody,
  CreationCleanupCompleteBody,
  CreationCleanupFailureBody,
  IdParams,
} from '../dtos'

/** Endpoints S2S consumidos pelo worker do member-shell (autenticado via gateway HMAC). */
export function creationCleanupRoutes(deps: {
  cleanup: CreationCleanupService
  internalToken?: string
}) {
  return new Elysia({ prefix: '/members/internal/creation-cleanups' })
    .onTransform(({ headers }) =>
      assertInternalCaller(headers['x-internal-token'], deps.internalToken),
    )
    .post(
      '/claim',
      async ({ body, set }) => {
        // `{ scopes: ['pensa'] }` = o worker sabe que limpeza de plano NÃO finaliza a conta.
        // Sem corpo (worker antigo, rollback do Kids) ele nunca recebe job de plano.
        const job = await deps.cleanup.claim(body?.scopes ?? [])
        if (!job) {
          set.status = 204
          return
        }
        return { job }
      },
      { body: CreationCleanupClaimBody },
    )
    .post(
      '/:id/complete',
      // `{ leaseToken }` só no apagamento de um sujeito: a ficha velha confirma nada (`false`).
      async ({ params, body }) => ({
        completed: await deps.cleanup.complete(params.id, body?.leaseToken),
      }),
      { params: IdParams, body: CreationCleanupCompleteBody },
    )
    .post(
      '/:id/fail',
      async ({ params, body }) => ({
        released: await deps.cleanup.fail(params.id, body.error, body.attempts, body.leaseToken),
      }),
      { params: IdParams, body: CreationCleanupFailureBody },
    )
}

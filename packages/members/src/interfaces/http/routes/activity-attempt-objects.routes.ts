import {
  AttemptObjectClaimSchema,
  AttemptObjectConfirmSchema,
  AttemptObjectFailureSchema,
} from '@sistemazero/core/activity-attempts'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { DrizzleActivityAttemptObjectsRepository } from '../../../infrastructure/persistence/drizzle/activity-attempt-objects.repository'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

/**
 * Fila de retirada dos arquivos das tentativas (P1-11, F2), só para o trabalhador do member-shell
 * (o mesmo escopo da demonstração privada). O `claim` primeiro põe na fila as licenças
 * abandonadas.
 */
export function activityAttemptObjectsRoutes(deps: {
  internalToken: string | undefined
  repository: Pick<
    DrizzleActivityAttemptObjectsRepository,
    'sweepAbandoned' | 'claim' | 'confirm' | 'fail'
  >
}) {
  return new Elysia({ prefix: '/members/internal/activity-attempt-objects' })
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.internalToken?.trim()) throw new UnauthorizedError('Limpeza privada indisponível.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      assertMemberShellConsumer(headers['x-consumer-id'])
      if (headers.authorization || Object.keys(headers).some((key) => key.startsWith('x-auth-')))
        throw new UnauthorizedError('Use o propósito privado de remoção.')
    })
    .post(
      '/claim',
      async ({ set }) => {
        await deps.repository.sweepAbandoned()
        const job = await deps.repository.claim()
        if (!job) {
          set.status = 204
          return
        }
        return { job }
      },
      { body: AttemptObjectClaimSchema },
    )
    .post('/confirm', ({ body }) => deps.repository.confirm(body), {
      body: AttemptObjectConfirmSchema,
    })
    .post('/fail', async ({ body }) => ({ released: await deps.repository.fail(body) }), {
      body: AttemptObjectFailureSchema,
    })
}

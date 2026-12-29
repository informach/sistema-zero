import {
  DemoPrivateClaimSchema,
  DemoPrivateConfirmSchema,
  DemoPrivateFailureSchema,
} from '@sistemazero/core/activity-demo-private'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { DrizzleActivityDemoPrivateRepository } from '../../../infrastructure/persistence/drizzle/activity-demo-private.repository'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

/** Private scope, separate from the UGC cleanup API and its legacy account finalizer. */
export function activityDemoPrivateRoutes(deps: {
  internalToken: string | undefined
  repository: Pick<DrizzleActivityDemoPrivateRepository, 'claim' | 'confirm' | 'fail'>
}) {
  return new Elysia({ prefix: '/members/internal/activity-demo-private' })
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
        const job = await deps.repository.claim()
        if (!job) {
          set.status = 204
          return
        }
        return { job }
      },
      { body: DemoPrivateClaimSchema },
    )
    .post('/confirm', ({ body }) => deps.repository.confirm(body), {
      body: DemoPrivateConfirmSchema,
    })
    .post('/fail', async ({ body }) => ({ released: await deps.repository.fail(body) }), {
      body: DemoPrivateFailureSchema,
    })
}

import {
  CanonicalObjectRetirementClaimSchema,
  CanonicalObjectRetirementConfirmSchema,
  CanonicalObjectRetirementFailureSchema,
} from '@sistemazero/core/creations/canonical-object-retirement'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { CanonicalCreationRetirementService } from '../../../application/admin/creation-cleanup/canonical-creation-retirement.service'
import { CanonicalRetirementUnavailableError } from '../../../domain/creations/canonical-retirement.errors'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

/** Contrato próprio: nenhum ID da fila canônica passa pelo ACK genérico das filas antigas. */
export function canonicalCreationRetirementRoutes(deps: {
  internalToken: string | undefined
  service: Pick<CanonicalCreationRetirementService, 'claim' | 'confirm' | 'fail'>
}) {
  return new Elysia({ prefix: '/members/internal/creation-retirements' })
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.internalToken?.trim()) throw new CanonicalRetirementUnavailableError()
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      assertMemberShellConsumer(headers['x-consumer-id'])
      if (headers.authorization || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Use a intenção interna de limpeza.')
    })
    .post(
      '/claim',
      async ({ set }) => {
        const job = await deps.service.claim()
        if (!job) {
          set.status = 204
          return
        }
        return { job }
      },
      { body: CanonicalObjectRetirementClaimSchema.unwrap() },
    )
    .post('/confirm', ({ body }) => deps.service.confirm(body), {
      body: CanonicalObjectRetirementConfirmSchema.unwrap(),
    })
    .post('/fail', async ({ body }) => ({ released: await deps.service.fail(body) }), {
      body: CanonicalObjectRetirementFailureSchema.unwrap(),
    })
}

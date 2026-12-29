import {
  CourseCreditApplyCommandSchema,
  CourseCreditReserveCommandSchema,
  CourseCreditSourcesRequestSchema,
  CourseCreditStartCommandSchema,
} from '@sistemazero/core/family-commerce'
import { Elysia, t } from 'elysia'
import type { z } from 'zod'
import {
  type CourseCreditService,
  toCourseCreditView,
} from '../../../application/course-credit/course-credit.service'
import { ValidationError } from '../../../domain/shared/errors'
import type { RateLimiter } from '../../../infrastructure/security/rate-limiter'
import { type AuthDeps, authenticateConsumer } from '../auth'
import { PayloadTooLargeError, TooManyRequestsError } from '../errors'
import { isOversizeBody } from '../raw-body'

const UUID = '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
const params = { params: t.Object({ id: t.String({ pattern: UUID }) }) }

/** Corpo fora do contrato do core vira 400 de validação, nunca 500. */
function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) throw new ValidationError('Pedido do crédito do curso inválido.')
  return result.data
}

/**
 * Crédito do curso avulso na primeira assinatura da família (proposta Família), sempre no escopo
 * do consumidor autenticado (só o funil pela borda). Nenhuma cobrança nem `payment.paid` nasce
 * daqui; os corpos são validados pelo contrato do core.
 */
export function courseCreditsRoutes(deps: {
  auth: AuthDeps
  rateLimiter: RateLimiter
  courseCredits: CourseCreditService
}) {
  return new Elysia({ prefix: '/payments/course-credits' })
    .derive(async ({ request, server, headers }) => {
      if (isOversizeBody(request)) throw new PayloadTooLargeError()
      const consumer = await authenticateConsumer(deps.auth, { request, server, headers })
      const limit = await deps.rateLimiter.check(consumer.id)
      if (!limit.allowed) throw new TooManyRequestsError(limit.retryAfterSeconds)
      return { consumer }
    })
    .onAfterHandle(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .post('/sources', async ({ consumer, body }) => ({
      sources: await deps.courseCredits.sources(
        consumer.id,
        parse(CourseCreditSourcesRequestSchema, body),
      ),
    }))
    .post('/', async ({ consumer, body, set }) => {
      const result = await deps.courseCredits.reserve(
        consumer.id,
        parse(CourseCreditReserveCommandSchema, body),
      )
      set.status = result.created ? 201 : 200
      return { claim: toCourseCreditView(result.claim) }
    })
    .post(
      '/:id/start',
      async ({ consumer, params, body }) => ({
        claim: toCourseCreditView(
          await deps.courseCredits.start(
            consumer.id,
            params.id,
            parse(CourseCreditStartCommandSchema, body).targets,
          ),
        ),
      }),
      params,
    )
    .post(
      '/:id/apply',
      async ({ consumer, params, body }) => ({
        claim: toCourseCreditView(
          await deps.courseCredits.apply(
            consumer.id,
            params.id,
            parse(CourseCreditApplyCommandSchema, body).zeroCharge,
          ),
        ),
      }),
      params,
    )
    .post(
      '/:id/release',
      async ({ consumer, params }) => ({
        claim: toCourseCreditView(await deps.courseCredits.release(consumer.id, params.id)),
      }),
      params,
    )
}

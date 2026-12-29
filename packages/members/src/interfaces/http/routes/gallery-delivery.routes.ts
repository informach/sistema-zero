import { UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { LearningGalleryExecution } from '../../../application/learning/learning-gallery-execution'
import { SchoolGalleryDeliveryClosedError } from '../../../domain/school-access/school-access.errors'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'
import type { LearnerSubjectFactory } from '../learner-subject'
import { learningExecutionRequest } from '../learning-execution-request'

const Params = z.strictObject({ lessonId: IdentityUuidSchema, blockId: IdentityUuidSchema })
const Input = z.strictObject({
  requestId: IdentityUuidSchema,
  revision: z.string().min(1).max(32),
  items: z
    .array(
      z.strictObject({
        itemId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
        revision: z.number().int().positive(),
        causalSha256: z
          .string()
          .regex(/^[a-f0-9]{64}$/)
          .optional(),
      }),
    )
    .min(1)
    .max(12),
  message: z.string().max(1000).optional(),
  messageSpoken: z.boolean().optional(),
})
export function galleryDeliveryRoutes(deps: {
  gallery: LearningGalleryExecution
  learnerSubject: LearnerSubjectFactory
  internalToken?: string
}) {
  return new Elysia({ name: 'gallery-delivery' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onTransform(({ headers }) => {
      if (!deps.internalToken?.trim())
        throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .post(
      '/lessons/:lessonId/blocks/:blockId/gallery-prepare',
      ({ headers, params, body, request }) => {
        // C2b: a galeria escolhe trabalhos da ferramenta livre, que o crachá não tem. Recusa
        // explícita, antes de resolver qualquer ator de conta.
        if (headers['x-auth-kids-context'] === 'school')
          throw new SchoolGalleryDeliveryClosedError()
        return deps.gallery.prepare(
          learningExecutionRequest(headers, deps.learnerSubject),
          params.lessonId,
          params.blockId,
          body,
          { signal: request.signal },
        )
      },
      { params: Params, body: Input },
    )
    .post(
      '/internal/lessons/:lessonId/blocks/:blockId/gallery-commit',
      ({ headers, params, body, request }) => {
        assertMemberShellConsumer(headers['x-consumer-id'])
        if (
          headers.authorization !== undefined ||
          Object.keys(headers).some((key) => key.startsWith('x-auth-'))
        )
          throw new UnauthorizedError('Use somente a origem privada da entrega.')
        return deps.gallery.commit(
          body.actor,
          params.lessonId,
          params.blockId,
          body.input,
          body.projectForChecks,
          { signal: request.signal, copyGeneration: body.copyGeneration },
        )
      },
      {
        params: Params,
        body: z.strictObject({
          actor: LearningDeliveryActorSchema,
          input: Input,
          projectForChecks: z.unknown(),
          copyGeneration: IdentityUuidSchema,
        }),
      },
    )
}

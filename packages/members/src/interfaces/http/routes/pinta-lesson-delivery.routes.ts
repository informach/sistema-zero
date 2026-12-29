import { UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { PintaLessonDeliveryInputSchema } from '@sistemazero/core/learning'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { LearningPintaDeliveryExecution } from '../../../application/learning/learning-gallery-execution'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'
import type { LearnerSubjectFactory } from '../learner-subject'
import { learningExecutionRequest } from '../learning-execution-request'

const Params = z.strictObject({ lessonId: IdentityUuidSchema, blockId: IdentityUuidSchema })
export function pintaLessonDeliveryRoutes(deps: {
  pintaDelivery: LearningPintaDeliveryExecution
  learnerSubject: LearnerSubjectFactory
  internalToken?: string
}) {
  return new Elysia({ name: 'pinta-lesson-delivery' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onTransform(({ headers }) => {
      if (!deps.internalToken?.trim())
        throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .post(
      '/lessons/:lessonId/blocks/:blockId/pinta-document-prepare',
      ({ headers, params, body, request }) =>
        deps.pintaDelivery.prepare(
          learningExecutionRequest(headers, deps.learnerSubject),
          params.lessonId,
          params.blockId,
          body,
          { signal: request.signal },
        ),
      { params: Params, body: PintaLessonDeliveryInputSchema },
    )
    .post(
      '/internal/lessons/:lessonId/blocks/:blockId/pinta-document-commit',
      ({ headers, params, body, request }) => {
        assertMemberShellConsumer(headers['x-consumer-id'])
        if (
          headers.authorization !== undefined ||
          Object.keys(headers).some((key) => key.startsWith('x-auth-'))
        )
          throw new UnauthorizedError('Use somente a origem privada da entrega.')
        return deps.pintaDelivery.commit(
          body.actor,
          params.lessonId,
          params.blockId,
          body.input,
          body.source,
          { signal: request.signal, copyGeneration: body.copyGeneration },
        )
      },
      {
        params: Params,
        body: z.strictObject({
          actor: LearningDeliveryActorSchema,
          input: PintaLessonDeliveryInputSchema,
          copyGeneration: IdentityUuidSchema,
          source: z.strictObject({
            storageKey: z.string().min(1).max(512),
            url: z.string().min(1).max(8192),
          }),
        }),
      },
    )
}

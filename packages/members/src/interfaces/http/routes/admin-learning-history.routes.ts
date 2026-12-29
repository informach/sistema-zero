import { randomUUID } from 'node:crypto'
import { InstantSchema } from '@sistemazero/core/contracts'
import { UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { AdminLearningHistoryService } from '../../../application/learning/admin-learning-history.service'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { AdminLearningHistoryCursorSchema } from '../../../domain/ports/admin-learning-history-reader.port'
import { assertInternalCaller } from '../auth'
import { learningHistoryActor } from './learning-history-admin.routes'

const Params = z.strictObject({
  subjectKind: z.enum(['adult_account', 'learner_profile']),
  subjectId: IdentityUuidSchema,
})
const Query = z
  .strictObject({
    audience: z.enum(['kids', 'adult']).optional(),
    learner: z.enum(['child', 'parents']).optional(),
    afterAt: AdminLearningHistoryCursorSchema.unwrap().shape.at.optional(),
    afterId: IdentityUuidSchema.optional(),
  })
  .refine(
    (query) => Boolean(query.afterAt) === Boolean(query.afterId),
    'Informe o cursor completo.',
  )

/** Namespace explícito e autoridade própria atual; não usa o público do curso para escolher o aluno. */
export function adminLearningHistoryRoutes(deps: {
  service: Pick<AdminLearningHistoryService, 'ratings' | 'certificates'>
  internalToken: string | undefined
}) {
  const request = (headers: Record<string, string | undefined>, params: z.infer<typeof Params>) => {
    const actor = learningHistoryActor(headers, 'certificados e avaliações'),
      expires = InstantSchema.safeParse(headers[SESSION_EXPIRATION_HEADER])
    if (!expires.success)
      throw new UnauthorizedError('Entre novamente com a sua conta da administração.')
    return {
      actor: { ...actor, jwtExpiresAt: expires.data },
      operationId: randomUUID(),
      subject:
        params.subjectKind === 'learner_profile'
          ? { kind: 'learner_profile' as const, profileId: params.subjectId }
          : { kind: 'adult_account' as const, accountId: params.subjectId },
    }
  }
  const filter = (query: z.infer<typeof Query>) => ({
    ...(query.audience ? { audience: query.audience } : {}),
    ...(query.learner ? { learner: query.learner } : {}),
    ...(query.afterAt && query.afterId ? { after: { at: query.afterAt, id: query.afterId } } : {}),
  })
  return new Elysia({ prefix: '/members/admin/learners' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onBeforeHandle(({ headers }) => {
      if (!deps.internalToken?.trim()) throw new LearningIdentityUnavailableError()
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .get(
      '/:subjectKind/:subjectId/ratings',
      ({ params, query, headers }) => deps.service.ratings(request(headers, params), filter(query)),
      { params: Params, query: Query },
    )
    .get(
      '/:subjectKind/:subjectId/certificates',
      ({ params, query, headers }) =>
        deps.service.certificates(request(headers, params), filter(query)),
      { params: Params, query: Query },
    )
}

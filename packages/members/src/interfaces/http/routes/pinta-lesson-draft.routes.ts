import { PintaLessonDraftSealProofSchema } from '@sistemazero/core/creations/pinta-lesson-storage'
import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import {
  assertInternalCaller,
  assertMemberShellConsumer,
  isPrivilegedActor,
  resolveAccountId,
  resolveAdultLearnerId,
  resolveCourseSession,
  resolveLearnerSubjectKind,
  resolveUserId,
} from '../auth'
import type { CreationsRoutesDeps } from './creations.routes'

const Id = t.String({ format: 'uuid' })
const Params = t.Object({ blockId: Id })
const Query = t.Object({ audience: t.Optional(t.Union([t.Literal('kids'), t.Literal('adult')])) })
const Actor = t.Object(
  { userId: Id, accountId: Id, privileged: t.Boolean() },
  { additionalProperties: false },
)
export function pintaLessonDraftRoutes(deps: CreationsRoutesDeps) {
  const route = new Elysia({ name: 'pinta-lesson-draft', prefix: '/members' })
  const select = (audience: 'kids' | 'adult' = 'kids') => {
    const service = deps.pintaLessonSeal?.[audience]
    if (!service) throw new ForbiddenError('Biblioteca indisponível.')
    return service
  }
  return route
    .onTransform(({ headers }) =>
      assertInternalCaller(headers['x-internal-token'], deps.internalToken),
    )
    .post(
      '/creations/lesson-pinta/:blockId/lesson-seal-prepare',
      ({ headers, params, body, query, request }) => {
        if (query.audience === 'adult') resolveAdultLearnerId(headers)
        return select(query.audience).prepare(
          {
            userId: resolveUserId(headers),
            accountId: resolveAccountId(headers),
            subjectKind: resolveLearnerSubjectKind(headers),
            // Jornada única (J7): o app da sessão também decide o curso do rascunho.
            session: resolveCourseSession(headers),
            privileged: isPrivilegedActor(headers),
          },
          params.blockId,
          body.revision,
          request.signal,
        )
      },
      {
        params: Params,
        query: Query,
        body: t.Object(
          { revision: t.Integer({ minimum: 1, maximum: Number.MAX_SAFE_INTEGER }) },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/internal/creations/lesson-pinta/:blockId/lesson-seal-commit',
      ({ headers, params, body, request }) => {
        assertMemberShellConsumer(headers['x-consumer-id'])
        const proof = PintaLessonDraftSealProofSchema.safeParse(body.proof)
        if (!proof.success) throw new ValidationError('Confirmação privada inválida.')
        return select(proof.data.ticket.audience).commit(
          {
            ...body.actor,
            // Jornada única: o selo é emitido para um público, que é o namespace do sujeito.
            subjectKind:
              proof.data.ticket.audience === 'kids' ? 'learner_profile' : 'adult_account',
          },
          params.blockId,
          proof.data,
          request.signal,
        )
      },
      {
        params: Params,
        body: t.Object({ actor: Actor, proof: t.Unknown() }, { additionalProperties: false }),
      },
    )
}

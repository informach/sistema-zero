import { UnauthorizedError } from '@sistemazero/core/http'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { SchoolOriginLessonCreationsService } from '../../../application/school-access/school-origin-lesson-creations.service'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

const UNAVAILABLE = {
  error: {
    code: 'SCHOOL_ORIGIN_LESSON_CREATIONS_UNAVAILABLE',
    message: 'Os trabalhos da aula deste perfil não estão disponíveis agora.',
  },
}
const Params = z.strictObject({
  tool: z.enum(['lesson-studio', 'lesson-pinta', 'lesson-molda', 'lesson-pensa']),
  blockId: z.uuid(),
})
/** Só a sessão do perfil do Kids (as claims que o BFF conferiu); conta e crachá não entram. */
const ProfileActor = LearningDeliveryActorSchema.refine((actor) => actor.kind === 'learner_profile')
const Target = { actor: ProfileActor, lessonId: z.uuid() }

export interface SchoolOriginLessonCreationsRoutesDeps {
  internalToken?: string
  /** Sem o serviço montado, as rotas respondem 424. */
  service?: Pick<
    SchoolOriginLessonCreationsService,
    'read' | 'download' | 'reserve' | 'intent' | 'confirm' | 'remove'
  >
}

/**
 * C3b (Sistema Zero Escola): o transporte privado dos rascunhos da aula em casa do perfil que a
 * família assumiu da escola. A mesma forma do transporte do crachá (C1): só o BFF do member-shell
 * (HMAC, consumidor `member-shell`, token interno), sem `authorization` nem `x-auth-*`. O corpo só
 * aceita o ator `learner_profile` (a sessão do perfil no aparelho da família); o Members confere a
 * fonte atual no Auth em cada operação e decide pela proveniência guardada se o perfil é da escola.
 *
 * Ler (`read`), baixar (`download`), reservar (`reserve`, sem admissão: o perfil já foi admitido no
 * resgate), a intenção aceita (`intent`), confirmar (`confirm`) e apagar (`remove`). Só `POST`.
 */
export function schoolOriginLessonCreationsRoutes(deps: SchoolOriginLessonCreationsRoutesDeps) {
  const base = '/members/internal/school-origin/lesson-creations/:tool/:blockId'
  return new Elysia({ name: 'school-origin-lesson-creations' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onTransform(({ headers }) => {
      if (!deps.internalToken?.trim())
        throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      assertMemberShellConsumer(headers['x-consumer-id'])
      if (
        headers.authorization !== undefined ||
        Object.keys(headers).some((key) => key.startsWith('x-auth-'))
      )
        throw new UnauthorizedError('Use somente a origem privada do perfil.')
    })
    .post(
      `${base}/read`,
      ({ params, body, set }) => {
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.service.read({ ...body, ...params })
      },
      { params: Params, body: z.strictObject(Target) },
    )
    .post(
      `${base}/download`,
      ({ params, body, set }) => {
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.service.download({ ...body, ...params })
      },
      { params: Params, body: z.strictObject(Target) },
    )
    .post(
      `${base}/reserve`,
      ({ params, body, set }) => {
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        const { request, ...target } = body
        return deps.service.reserve({ ...target, ...params }, request)
      },
      { params: Params, body: z.strictObject({ ...Target, request: z.unknown() }) },
    )
    .post(
      `${base}/intent`,
      ({ params, body, set }) => {
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        const { operationId, ...target } = body
        return deps.service.intent({ ...target, ...params }, operationId)
      },
      { params: Params, body: z.strictObject({ ...Target, operationId: z.uuid() }) },
    )
    .post(
      `${base}/confirm`,
      ({ params, body, set }) => {
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        const { proof, ...target } = body
        return deps.service.confirm({ ...target, ...params }, proof)
      },
      { params: Params, body: z.strictObject({ ...Target, proof: z.unknown() }) },
    )
    .post(
      `${base}/remove`,
      ({ params, body, set }) => {
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        const { baseRevision, maxFormatVersion, ...target } = body
        return deps.service.remove({ ...target, ...params }, { baseRevision, maxFormatVersion })
      },
      {
        params: Params,
        body: z.strictObject({
          ...Target,
          baseRevision: z.number().int().nonnegative(),
          maxFormatVersion: z.number().int().min(1).max(65_535),
        }),
      },
    )
}

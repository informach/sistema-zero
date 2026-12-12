import { ValidationError } from '@sistemazero/core/errors'
import { UnauthorizedError } from '@sistemazero/core/http'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { CanonicalLessonCreationsService } from '../../../application/creations/canonical-lesson-creations.service'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

const UNAVAILABLE = {
  error: {
    code: 'LESSON_CREATIONS_UNAVAILABLE',
    message: 'Os trabalhos da aula não estão disponíveis agora.',
  },
}
const Params = z.strictObject({
  tool: z.enum(['lesson-studio', 'lesson-pinta', 'lesson-molda', 'lesson-pensa']),
  blockId: z.uuid(),
})
/**
 * A sessão do perfil do Kids ou a do adulto (as claims que o BFF conferiu); o crachá não entra.
 * `subjectId` repete o sujeito do ator (o perfil ou a conta) num campo só, para a borda limitar por
 * sujeito; tem de ser igual ao do ator.
 */
const Target = { actor: LearningDeliveryActorSchema, subjectId: z.uuid(), lessonId: z.uuid() }
type TargetBody = {
  actor: z.infer<typeof LearningDeliveryActorSchema>
  subjectId: string
  lessonId: string
}

/** O alvo do serviço: o sujeito do corpo tem de ser o do ator (400 se não for). */
function target(body: TargetBody, params: z.infer<typeof Params>) {
  const { actor, subjectId, lessonId } = body
  const expected = actor.kind === 'learner_profile' ? actor.actor.profileId : actor.accountId
  if (subjectId.toLowerCase() !== expected.toLowerCase())
    throw new ValidationError('O sujeito não corresponde ao ator.')
  return { actor, lessonId, ...params }
}

export interface CanonicalLessonCreationsRoutesDeps {
  internalToken?: string
  /** Sem o serviço montado, as rotas respondem 424. */
  service?: Pick<
    CanonicalLessonCreationsService,
    'read' | 'download' | 'reserve' | 'intent' | 'confirm' | 'remove'
  >
}

/**
 * Virada, lote V5: o transporte privado dos rascunhos da aula no armazenamento canônico para todo
 * sujeito de uma sessão de conta (generaliza o transporte da casa da escola, C3b, que segue como
 * está). A mesma forma: só o BFF do member-shell (HMAC, consumidor `member-shell`, token interno),
 * sem `authorization` nem `x-auth-*`, só `POST`. O corpo aceita o ator `learner_profile` ou
 * `adult_account`; o Members confere a fonte atual no Auth em cada operação. O perfil da escola segue
 * a regra do C3b em qualquer modo; a família e o adulto só com a fonte global em `canonical`
 * (`legacy`: 409 `CREATION_REOPEN_REQUIRED`; `frozen`: 503 `CREATION_SOURCE_MIGRATING`).
 */
export function canonicalLessonCreationsRoutes(deps: CanonicalLessonCreationsRoutesDeps) {
  const base = '/members/internal/lesson-creations/:tool/:blockId'
  return new Elysia({ name: 'canonical-lesson-creations' })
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
        throw new UnauthorizedError('Use somente a origem privada da sessão.')
    })
    .post(
      `${base}/read`,
      ({ params, body, set }) => {
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.service.read(target(body, params))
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
        return deps.service.download(target(body, params))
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
        const { request, ...rest } = body
        return deps.service.reserve(target(rest, params), request)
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
        const { operationId, ...rest } = body
        return deps.service.intent(target(rest, params), operationId)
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
        const { proof, ...rest } = body
        return deps.service.confirm(target(rest, params), proof)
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
        const { baseRevision, maxFormatVersion, ...rest } = body
        return deps.service.remove(target(rest, params), { baseRevision, maxFormatVersion })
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

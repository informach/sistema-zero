import { UnauthorizedError } from '@sistemazero/core/http'
import { SchoolLearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { SchoolLessonCreationsService } from '../../../application/school-access/school-lesson-creations.service'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

const UNAVAILABLE = {
  error: {
    code: 'SCHOOL_LESSON_CREATIONS_UNAVAILABLE',
    message: 'Os trabalhos da aula da escola não estão disponíveis agora.',
  },
}
const Params = z.strictObject({
  tool: z.enum(['lesson-studio', 'lesson-pinta', 'lesson-molda', 'lesson-pensa']),
  blockId: z.uuid(),
})
const Target = { actor: SchoolLearningDeliveryActorSchema, lessonId: z.uuid() }

export interface SchoolLessonCreationsRoutesDeps {
  internalToken?: string
  /** Sem o serviço montado, as rotas respondem 424. */
  service?: Pick<
    SchoolLessonCreationsService,
    'read' | 'download' | 'reserve' | 'intent' | 'confirm' | 'remove'
  >
}

/**
 * C1 (Sistema Zero Escola): o transporte privado dos rascunhos da aula da sessão do crachá.
 * Só o BFF do member-shell (HMAC, consumidor `member-shell`, token interno), sem `authorization`
 * nem cabeçalho `x-auth-*`: a identidade vem das claims do crachá que o BFF conferiu, e o Members
 * confere a fonte atual no Auth em cada operação. Nenhum ator de conta, de responsável ou de
 * suporte entra aqui (o corpo só aceita `school_student`).
 *
 * Todas são `POST` (a fonte atual é privada e não cabe numa query): ler (`read`), baixar
 * (`download`, a revisão e a fonte que o BFF usa para derivar o que assina), reservar (`reserve`,
 * com a admissão explícita antes), a intenção aceita (`intent`), confirmar (`confirm`, com a prova
 * dos bytes) e apagar (`remove`).
 */
export function schoolLessonCreationsRoutes(deps: SchoolLessonCreationsRoutesDeps) {
  const base = '/members/internal/school-student/lesson-creations/:tool/:blockId'
  return new Elysia({ name: 'school-lesson-creations' })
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
        throw new UnauthorizedError('Use somente a origem privada do tablet da escola.')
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

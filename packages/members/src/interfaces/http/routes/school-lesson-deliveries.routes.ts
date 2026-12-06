import { UnauthorizedError } from '@sistemazero/core/http'
import {
  PintaLessonDeliveryInputSchema,
  SchoolLessonGalleryDeliveryInputSchema,
  SchoolLessonGalleryVerifiedSchema,
} from '@sistemazero/core/learning'
import { SchoolLearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { SchoolLessonDeliveryService } from '../../../application/school-access/school-lesson-delivery.service'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

const UNAVAILABLE = {
  error: {
    code: 'SCHOOL_LESSON_DELIVERIES_UNAVAILABLE',
    message: 'A entrega da aula da escola não está disponível agora.',
  },
}
const Params = z.strictObject({ lessonId: z.uuid(), blockId: z.uuid() })
const Target = { actor: SchoolLearningDeliveryActorSchema, input: PintaLessonDeliveryInputSchema }
const GalleryTarget = {
  actor: SchoolLearningDeliveryActorSchema,
  input: SchoolLessonGalleryDeliveryInputSchema,
}

export interface SchoolLessonDeliveriesRoutesDeps {
  internalToken?: string
  /** Sem o serviço montado, as rotas respondem 424. */
  service?: Pick<SchoolLessonDeliveryService, 'preparePinta' | 'commitPinta'> &
    /** D3: a galeria da aula; sem ela montada, as rotas da galeria respondem 424. */
    Partial<Pick<SchoolLessonDeliveryService, 'prepareGallery' | 'commitGallery'>>
}

/**
 * C2b (Sistema Zero Escola): o transporte privado da entrega do desenho do Pinta da sessão do
 * crachá. As mesmas guardas do C1: só o BFF do member-shell (HMAC, consumidor `member-shell`,
 * token interno), sem `authorization` nem cabeçalho `x-auth-*`. O corpo só aceita o ator
 * `school_student`; o Members confere a fonte atual no Auth em cada passo.
 *
 * - `prepare`: autoriza a aula e o bloco, lê o objeto canônico confirmado do C1, admite o perfil e
 *   reserva a cópia. Devolve a cópia a fazer e a fonte privada, de onde o BFF deriva o endereço.
 * - `commit`: relê a cópia feita, confere os bytes e grava a entrega pelo gravador canônico.
 *
 * D3: a galeria da aula (`gallery/.../prepare` e `/commit`) escolhe entre os trabalhos DESTA aula:
 *   o plano traz as cópias, a fonte privada e a impressão de cada trabalho; o BFF copia, confere os
 *   bytes e manda o que conferiu (`verified`), e o Members grava pelo gravador canônico.
 */
export function schoolLessonDeliveriesRoutes(deps: SchoolLessonDeliveriesRoutesDeps) {
  const base = '/members/internal/school-student/lesson-deliveries/pinta/:lessonId/:blockId'
  const galleryBase =
    '/members/internal/school-student/lesson-deliveries/gallery/:lessonId/:blockId'
  return new Elysia({ name: 'school-lesson-deliveries' })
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
      `${base}/prepare`,
      ({ params, body, set, request }) => {
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.service.preparePinta({ actor: body.actor, ...params }, body.input, {
          signal: request.signal,
        })
      },
      { params: Params, body: z.strictObject(Target) },
    )
    .post(
      `${base}/commit`,
      ({ params, body, set, request }) => {
        if (!deps.service) {
          set.status = 424
          return UNAVAILABLE
        }
        return deps.service.commitPinta({ actor: body.actor, ...params }, body.input, body.source, {
          signal: request.signal,
          copyGeneration: body.copyGeneration,
        })
      },
      {
        params: Params,
        body: z.strictObject({
          ...Target,
          copyGeneration: z.uuid(),
          source: z.strictObject({
            storageKey: z.string().min(1).max(512),
            url: z.string().min(1).max(8192),
          }),
        }),
      },
    )
    .post(
      `${galleryBase}/prepare`,
      ({ params, body, set, request }) => {
        const service = deps.service
        if (!service?.prepareGallery) {
          set.status = 424
          return UNAVAILABLE
        }
        return service.prepareGallery({ actor: body.actor, ...params }, body.input, {
          signal: request.signal,
        })
      },
      { params: Params, body: z.strictObject(GalleryTarget) },
    )
    .post(
      `${galleryBase}/commit`,
      ({ params, body, set, request }) => {
        const service = deps.service
        if (!service?.commitGallery) {
          set.status = 424
          return UNAVAILABLE
        }
        return service.commitGallery({ actor: body.actor, ...params }, body.input, body.verified, {
          signal: request.signal,
          copyGeneration: body.copyGeneration,
        })
      },
      {
        params: Params,
        body: z.strictObject({
          ...GalleryTarget,
          copyGeneration: z.uuid(),
          verified: SchoolLessonGalleryVerifiedSchema,
        }),
      },
    )
}

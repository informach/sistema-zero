import { UnauthorizedError } from '@sistemazero/core/http'
import {
  PintaLessonDeliveryInputSchema,
  SchoolLessonGalleryDeliveryInputSchema,
  SchoolLessonGalleryVerifiedSchema,
} from '@sistemazero/core/learning'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { SchoolOriginLessonDeliveryService } from '../../../application/school-access/school-origin-lesson-delivery.service'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

const UNAVAILABLE = {
  error: {
    code: 'SCHOOL_ORIGIN_LESSON_DELIVERIES_UNAVAILABLE',
    message: 'A entrega do desenho deste perfil não está disponível agora.',
  },
}
const Params = z.strictObject({ lessonId: z.uuid(), blockId: z.uuid() })
/** Só a sessão do perfil do Kids (as claims que o BFF conferiu); conta e crachá não entram. */
const ProfileActor = LearningDeliveryActorSchema.refine((actor) => actor.kind === 'learner_profile')
const Target = { actor: ProfileActor, input: PintaLessonDeliveryInputSchema }
const GalleryTarget = { actor: ProfileActor, input: SchoolLessonGalleryDeliveryInputSchema }

export interface SchoolOriginLessonDeliveriesRoutesDeps {
  internalToken?: string
  /** Sem o serviço montado, as rotas respondem 424. */
  service?: Pick<SchoolOriginLessonDeliveryService, 'preparePinta' | 'commitPinta'> &
    /** D3: a galeria da aula; sem ela montada, as rotas da galeria respondem 424. */
    Partial<Pick<SchoolOriginLessonDeliveryService, 'prepareGallery' | 'commitGallery'>>
}

/**
 * Revisão do C3b (Sistema Zero Escola): o transporte privado da entrega do desenho do Pinta em casa
 * do perfil que a família assumiu da escola. As mesmas guardas do C2b: só o BFF do member-shell
 * (HMAC, consumidor `member-shell`, token interno), sem `authorization` nem cabeçalho `x-auth-*`. O
 * corpo só aceita o ator `learner_profile`; o Members confere a fonte atual no Auth em cada passo.
 *
 * - `prepare`: autoriza a aula e o bloco sem gravar, lê o objeto canônico confirmado do bloco,
 *   confere a admissão que já existe (nunca admite) e reserva a cópia.
 * - `commit`: relê a cópia feita, confere os bytes e grava a entrega pelo gravador canônico.
 *
 * D3: a galeria da aula (`gallery/.../prepare` e `/commit`) escolhe entre os trabalhos DESTA aula:
 *   o plano traz as cópias, a fonte privada e a impressão de cada trabalho; o BFF copia, confere os
 *   bytes e manda o que conferiu (`verified`), e o Members grava pelo gravador canônico.
 */
export function schoolOriginLessonDeliveriesRoutes(deps: SchoolOriginLessonDeliveriesRoutesDeps) {
  const base = '/members/internal/school-origin/lesson-deliveries/pinta/:lessonId/:blockId'
  const galleryBase = '/members/internal/school-origin/lesson-deliveries/gallery/:lessonId/:blockId'
  return new Elysia({ name: 'school-origin-lesson-deliveries' })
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

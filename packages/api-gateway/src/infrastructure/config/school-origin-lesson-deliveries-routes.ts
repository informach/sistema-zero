import type { GatewayConfigInput } from './gateway-config.schema'
import {
  SCHOOL_LESSON_DELIVERY_KINDS,
  SCHOOL_LESSON_DELIVERY_OPERATIONS,
} from './school-lesson-creations-routes'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * Revisão do C3b (Sistema Zero Escola): o transporte privado da entrega do desenho do Pinta em casa
 * do perfil que a família assumiu da escola, do objeto canônico dos rascunhos da aula. A mesma forma
 * da entrega do crachá (C2b): as duas operações, só `POST`, só o HMAC do consumidor `member-shell`
 * (o BFF do Kids, que confere a sessão do perfil antes) e o token interno do Members. Nenhuma aceita
 * JWT: a política do Kids não as alcança, e o Members recusa `authorization` e qualquer `x-auth-*`.
 * O limite é por perfil (`actor.actor.profileId` do corpo). D3: a galeria da aula tem as mesmas duas
 * operações e as mesmas guardas, no caminho literal `gallery`.
 */
export function schoolOriginLessonDeliveriesGatewayRoutes(
  membersTransforms: Route['transforms'],
): Route[] {
  return SCHOOL_LESSON_DELIVERY_KINDS.flatMap((kind) =>
    Object.entries(SCHOOL_LESSON_DELIVERY_OPERATIONS).map(
      ([operation, maxBodyBytes]): Route => ({
        id: `members-internal-school-origin-lesson-delivery-${kind}-${operation}`,
        methods: ['POST'],
        pathPattern: `/members/internal/school-origin/lesson-deliveries/${kind}/:lessonId/:blockId/${operation}`,
        service: 'members',
        auth: {
          required: true,
          mode: 'any',
          strategies: ['hmac'],
          allowedConsumers: ['member-shell'],
        },
        transforms: membersTransforms,
        // A confirmação relê a cópia (o Pinta) ou confere de novo cada trabalho (a galeria), 55 s.
        timeoutMs: operation === 'commit' ? 55_000 : 15_000,
        rateLimit: {
          max: 20,
          windowMs: 60_000,
          by: 'json-field',
          field: 'actor.actor.profileId',
        },
        maxBodyBytes,
      }),
    ),
  )
}

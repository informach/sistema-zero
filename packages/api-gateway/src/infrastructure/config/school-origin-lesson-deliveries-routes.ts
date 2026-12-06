import type { GatewayConfigInput } from './gateway-config.schema'
import { SCHOOL_LESSON_DELIVERY_OPERATIONS } from './school-lesson-creations-routes'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * Revisão do C3b (Sistema Zero Escola): o transporte privado da entrega do desenho do Pinta em casa
 * do perfil que a família assumiu da escola, do objeto canônico dos rascunhos da aula. A mesma forma
 * da entrega do crachá (C2b): as duas operações, só `POST`, só o HMAC do consumidor `member-shell`
 * (o BFF do Kids, que confere a sessão do perfil antes) e o token interno do Members. Nenhuma aceita
 * JWT: a política do Kids não as alcança, e o Members recusa `authorization` e qualquer `x-auth-*`.
 * O limite é por perfil (`actor.actor.profileId` do corpo). A galeria não tem rota.
 */
export function schoolOriginLessonDeliveriesGatewayRoutes(
  membersTransforms: Route['transforms'],
): Route[] {
  return Object.entries(SCHOOL_LESSON_DELIVERY_OPERATIONS).map(([operation, maxBodyBytes]) => ({
    id: `members-internal-school-origin-lesson-delivery-pinta-${operation}`,
    methods: ['POST'],
    pathPattern: `/members/internal/school-origin/lesson-deliveries/pinta/:lessonId/:blockId/${operation}`,
    service: 'members',
    auth: {
      required: true,
      mode: 'any',
      strategies: ['hmac'],
      allowedConsumers: ['member-shell'],
    },
    transforms: membersTransforms,
    // A confirmação relê a cópia inteira no Members (como a entrega da conta e do crachá, 55 s).
    timeoutMs: operation === 'commit' ? 55_000 : 15_000,
    rateLimit: { max: 20, windowMs: 60_000, by: 'json-field', field: 'actor.actor.profileId' },
    maxBodyBytes,
  }))
}

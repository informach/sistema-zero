import type { GatewayConfigInput } from './gateway-config.schema'
import {
  SCHOOL_LESSON_CREATION_OPERATIONS,
  SCHOOL_LESSON_CREATION_TOOLS,
} from './school-lesson-creations-routes'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * C3b (Sistema Zero Escola): o transporte privado dos rascunhos da aula em casa do perfil que a
 * família assumiu da escola. A mesma forma do transporte do crachá (C1): cada ferramenta no seu
 * caminho literal, as seis operações, só `POST`, só o HMAC do consumidor `member-shell` (o BFF do
 * Kids, que confere a sessão do perfil antes) e o token interno do Members. Nenhuma aceita JWT: a
 * política do Kids não as alcança, e o Members recusa `authorization` e qualquer `x-auth-*`. O
 * limite é por perfil (`actor.actor.profileId` do corpo).
 */
export function schoolOriginLessonCreationsGatewayRoutes(
  membersTransforms: Route['transforms'],
): Route[] {
  const routes: Route[] = []
  for (const tool of SCHOOL_LESSON_CREATION_TOOLS)
    for (const [operation, maxBodyBytes] of Object.entries(SCHOOL_LESSON_CREATION_OPERATIONS))
      routes.push({
        id: `members-internal-school-origin-lesson-creations-${tool}-${operation}`,
        methods: ['POST'],
        pathPattern: `/members/internal/school-origin/lesson-creations/${tool}/:blockId/${operation}`,
        service: 'members',
        auth: {
          required: true,
          mode: 'any',
          strategies: ['hmac'],
          allowedConsumers: ['member-shell'],
        },
        transforms: membersTransforms,
        timeoutMs: 15_000,
        rateLimit: {
          max: operation === 'remove' ? 30 : 120,
          windowMs: 60_000,
          by: 'json-field',
          field: 'actor.actor.profileId',
        },
        maxBodyBytes,
      })
  return routes
}

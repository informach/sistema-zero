import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/** As três ferramentas da aula, cada uma no seu caminho literal (nenhum `:tool` genérico). */
export const SCHOOL_LESSON_CREATION_TOOLS = [
  'lesson-studio',
  'lesson-pinta',
  'lesson-molda',
] as const
/** As operações do transporte privado, com o teto do corpo de cada uma. */
export const SCHOOL_LESSON_CREATION_OPERATIONS = {
  read: 2 * 1024,
  download: 2 * 1024,
  // O pedido leva a miniatura (até 12 mil caracteres) e até 128 partes com dois hashes.
  reserve: 64 * 1024,
  intent: 2 * 1024,
  // A prova leva até 128 partes com dois hashes.
  confirm: 32 * 1024,
  remove: 2 * 1024,
} as const

/**
 * C1 (Sistema Zero Escola): o transporte privado dos rascunhos da aula da sessão do crachá. Só o
 * HMAC do consumidor `member-shell` (o BFF do tablet, que confere o token do crachá antes), com o
 * token interno do Members. Nenhuma destas rotas aceita JWT: a sessão do crachá não as alcança
 * pela política do Kids, e o Members recusa `authorization` e qualquer `x-auth-*`. O limite é por
 * perfil do crachá (`actor.school.profileId` do corpo).
 */
export function schoolLessonCreationsGatewayRoutes(
  membersTransforms: Route['transforms'],
): Route[] {
  const routes: Route[] = []
  for (const tool of SCHOOL_LESSON_CREATION_TOOLS)
    for (const [operation, maxBodyBytes] of Object.entries(SCHOOL_LESSON_CREATION_OPERATIONS))
      routes.push({
        id: `members-internal-school-lesson-creations-${tool}-${operation}`,
        methods: ['POST'],
        pathPattern: `/members/internal/school-student/lesson-creations/${tool}/:blockId/${operation}`,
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
          field: 'actor.school.profileId',
        },
        maxBodyBytes,
      })
  return routes
}

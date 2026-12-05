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

/** C2b: as duas operações da entrega do desenho do Pinta, com o teto do corpo de cada uma. */
export const SCHOOL_LESSON_DELIVERY_OPERATIONS = {
  // O ator do crachá e o pedido pequeno da entrega (até 1.000 caracteres de recado).
  prepare: 8 * 1024,
  // O mesmo, mais a geração da cópia e o endereço assinado que o BFF leu.
  commit: 16 * 1024,
} as const

/**
 * C2b (Sistema Zero Escola): o transporte privado da entrega do desenho do Pinta da sessão do
 * crachá, do objeto canônico do C1. As mesmas guardas dos rascunhos: só o HMAC do `member-shell`,
 * o token interno do Members, nenhum JWT (a política do Kids não alcança) e o limite por perfil do
 * crachá. A entrega pela galeria não tem rota: segue fechada ao crachá.
 */
export function schoolLessonDeliveriesGatewayRoutes(
  membersTransforms: Route['transforms'],
): Route[] {
  return Object.entries(SCHOOL_LESSON_DELIVERY_OPERATIONS).map(([operation, maxBodyBytes]) => ({
    id: `members-internal-school-lesson-delivery-pinta-${operation}`,
    methods: ['POST'],
    pathPattern: `/members/internal/school-student/lesson-deliveries/pinta/:lessonId/:blockId/${operation}`,
    service: 'members',
    auth: {
      required: true,
      mode: 'any',
      strategies: ['hmac'],
      allowedConsumers: ['member-shell'],
    },
    transforms: membersTransforms,
    // A confirmação relê a cópia inteira no Members (como a entrega da conta, 55 s).
    timeoutMs: operation === 'commit' ? 55_000 : 15_000,
    rateLimit: { max: 20, windowMs: 60_000, by: 'json-field', field: 'actor.school.profileId' },
    maxBodyBytes,
  }))
}

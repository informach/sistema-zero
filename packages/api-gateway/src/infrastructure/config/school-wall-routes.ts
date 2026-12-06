import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

const UUID = ':postId'
const STUDENT = '/institutions/school-student/wall'
const SPACE = '/institutions/space/:institutionId/school/wall'

/** C4: as rotas do mural da escola na borda, uma a uma (o teste confere caminho por caminho). */
export const SCHOOL_WALL_STUDENT_ROUTES = [
  ['institutions-school-student-wall', 'GET', STUDENT],
  ['institutions-school-student-wall-post', 'GET', `${STUDENT}/posts/${UUID}`],
  ['institutions-school-student-wall-submit', 'POST', `${STUDENT}/posts`],
  ['institutions-school-student-wall-play', 'POST', `${STUDENT}/posts/${UUID}/play`],
  ['institutions-school-student-wall-withdraw', 'POST', `${STUDENT}/posts/${UUID}/withdraw`],
] as const

export const SCHOOL_WALL_SPACE_ROUTES = [
  ['institutions-space-school-wall', 'GET', SPACE],
  ['institutions-space-school-wall-attention', 'GET', `${SPACE}/attention`],
  ['institutions-space-school-wall-decision', 'POST', `${SPACE}/posts/${UUID}/decision`],
  ['institutions-space-school-wall-play', 'POST', `${SPACE}/posts/${UUID}/play`],
] as const

export const SCHOOL_WALL_HUB_ROUTES = [
  ['hub-internal-school-wall-submit', '/hub/internal/school-wall/submit'],
  ['hub-internal-school-wall-query', '/hub/internal/school-wall/query'],
  // Revisão do C4: a conta exata por autor (o P1 e o número da aba do P2).
  ['hub-internal-school-wall-count', '/hub/internal/school-wall/count'],
  ['hub-internal-school-wall-decide', '/hub/internal/school-wall/decide'],
  ['hub-internal-school-wall-withdraw', '/hub/internal/school-wall/withdraw'],
] as const

export const SCHOOL_WALL_MEMBERS_ROUTES = [
  ['members-internal-school-wall-sources', '/members/internal/school-wall/sources'],
  ['members-internal-school-wall-download', '/members/internal/school-wall/download'],
] as const

/**
 * D2: o ambiente Python do jogo do mural, só do consumidor HMAC `member-shell` (o BFF do tablet e
 * o do Escola, que acabaram de confirmar o envio no serviço das escolas e conferiram os bytes).
 */
export const SCHOOL_WALL_RUNTIME_ROUTES = [
  ['members-internal-school-wall-runtime', '/members/internal/school-wall/runtime'],
] as const

/** O que o consumidor HMAC `institutions` alcança do mural (o hub e o Members), e nada mais. */
export const SCHOOL_WALL_CONSUMER_ROUTE_IDS = [
  ...SCHOOL_WALL_HUB_ROUTES.map(([id]) => id),
  ...SCHOOL_WALL_MEMBERS_ROUTES.map(([id]) => id),
] as const

/**
 * C4 (Sistema Zero Escola, S03): o mural da escola na borda.
 *
 * - O aluno no tablet (`/institutions/school-student/wall*`): JWT da sessão do crachá, que a borda
 *   confere no Auth a cada pedido; a política do Kids abre ao crachá exatamente estes caminhos
 *   (`kids-access-policy.ts`). O serviço lê a escola da claim e a matrícula ativa de agora.
 * - A equipe no app Escola (`/institutions/space/:institutionId/school/wall*`): JWT de conta ativa,
 *   sem papel na borda; o serviço confere o vínculo de escola do cabeçalho, o convite aceito no banco
 *   e, ao decidir, o vínculo de novo no Auth. Decidir tem trilha de auditoria.
 * - O hub (`/hub/internal/school-wall/*`) e a fonte do jogo no Members
 *   (`/members/internal/school-wall/*`): só o HMAC do consumidor `institutions`, com o token
 *   interno do destino. A autoridade de agora vai no corpo (a escola e os autores que ela alcança):
 *   a escola inteira cabe em 2000 perfis, por isso o corpo maior da consulta e da decisão.
 * Nada do Hub, do Members ou do Auth abre ao crachá por aqui.
 */
export function schoolWallGatewayRoutes(opts: {
  transforms: Route['transforms']
  hubTransforms: Route['transforms']
  membersTransforms: Route['transforms']
}): Route[] {
  const student = {
    service: 'institutions',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms: opts.transforms,
    // O serviço chama o hub e o Members (a consulta e as fontes) antes de responder.
    timeoutMs: 15_000,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  const space = {
    ...student,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  const internal = {
    auth: {
      required: true,
      mode: 'any',
      strategies: ['hmac'],
      allowedConsumers: ['institutions'],
    },
    maxBodyBytes: 128 * 1024,
    timeoutMs: 10_000,
    // O disjuntor do agregado: o serviço das escolas é um principal só (todos os tablets).
    rateLimit: { max: 6_000, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  return [
    ...SCHOOL_WALL_STUDENT_ROUTES.map(
      ([id, method, pathPattern]): Route => ({
        ...student,
        id,
        methods: [method],
        pathPattern,
        ...(method === 'POST'
          ? { maxBodyBytes: 4 * 1024, rateLimit: { max: 30, windowMs: 60_000, by: 'principal' } }
          : {}),
      }),
    ),
    ...SCHOOL_WALL_SPACE_ROUTES.map(
      ([id, method, pathPattern]): Route => ({
        ...space,
        id,
        methods: [method],
        pathPattern,
        ...(method === 'POST'
          ? {
              maxBodyBytes: 4 * 1024,
              rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
              ...(id === 'institutions-space-school-wall-decision' ? { audit: {} } : {}),
            }
          : {}),
      }),
    ),
    ...SCHOOL_WALL_HUB_ROUTES.map(
      ([id, pathPattern]): Route => ({
        ...internal,
        id,
        methods: ['POST'],
        pathPattern,
        service: 'hub',
        transforms: opts.hubTransforms,
      }),
    ),
    ...SCHOOL_WALL_MEMBERS_ROUTES.map(
      ([id, pathPattern]): Route => ({
        ...internal,
        id,
        methods: ['POST'],
        pathPattern,
        service: 'members',
        transforms: opts.membersTransforms,
        maxBodyBytes: 32 * 1024,
      }),
    ),
  ]
}

/**
 * D2 (Sistema Zero Escola): o ambiente Python de um jogo do mural da escola. Só o HMAC do
 * consumidor `member-shell`, com o token interno do Members; nenhum JWT (a política do Kids não
 * alcança). O corpo leva o sujeito do projeto (o `requirements` vai a 1,5 MB), como o ambiente da
 * página pública. O limite é por envio do mural, como o da página pública é por jogo.
 */
export function schoolWallRuntimeGatewayRoutes(membersTransforms: Route['transforms']): Route[] {
  return SCHOOL_WALL_RUNTIME_ROUTES.map(
    ([id, pathPattern]): Route => ({
      id,
      methods: ['POST'],
      pathPattern,
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersTransforms,
      timeoutMs: 10_000,
      maxBodyBytes: 2_000_000,
      rateLimit: { max: 120, windowMs: 60_000, by: 'json-field', field: 'request.context.postId' },
    }),
  )
}

import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * Sistema Zero Escola, lote E6: o que o consumidor HMAC `institutions` grava no Members (as vagas e
 * as licenças da escola). Entram na lista `allowedRouteIds` do consumidor (`institutions-routes.ts`).
 */
export const SCHOOL_LICENSES_CONSUMER_ROUTE_IDS = [
  'members-internal-school-access-contract',
  'members-internal-school-access-seats',
  'members-internal-school-access-staff',
] as const

/**
 * E6: as rotas que só existem com o serviço das escolas (montadas junto do `institutionsGateway`).
 *
 * - As internas das vagas e das licenças no Members (`PUT /members/internal/school-access/*`): HMAC
 *   só do consumidor `institutions`, com o token interno do Members. O Members repete a conferência
 *   do consumidor e recusa o resto.
 * - A aula da Jornada no tablet da escola (`/members/school-student/lessons/:lessonId`, a posição do
 *   vídeo e a conclusão): JWT da sessão do crachá. O `kidsMayAccess` abre estas três para ela (e só
 *   para ela); o Members confere a vaga da escola da sessão a cada pedido.
 * - Lote K: a tentativa da escola na atividade da biblioteca no tablet
 *   (`POST /members/school-student/activities/:activityId/attempt`), também só da sessão do crachá.
 *   O Members confirma quem recebeu no serviço das escolas (a rota interna
 *   `institutions-internal-school-student-recipient`) e a vaga da biblioteca antes de gravar.
 */
export function schoolLicensesGatewayRoutes(membersTransforms: Route['transforms']): Route[] {
  const internal = {
    service: 'members',
    auth: {
      required: true,
      mode: 'any',
      strategies: ['hmac'],
      allowedConsumers: ['institutions'],
    },
    transforms: membersTransforms,
    timeoutMs: 15_000,
    rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  const tablet = {
    service: 'members',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms: membersTransforms,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  return [
    {
      ...internal,
      id: 'members-internal-school-access-contract',
      methods: ['PUT'],
      pathPattern: '/members/internal/school-access/contracts/:contractId',
      maxBodyBytes: 4 * 1024,
    },
    {
      // Até 200 vagas e 200 solturas por pedido (uuids): cabe em 32 KB.
      ...internal,
      id: 'members-internal-school-access-seats',
      methods: ['PUT'],
      pathPattern: '/members/internal/school-access/seats',
      maxBodyBytes: 32 * 1024,
    },
    {
      ...internal,
      id: 'members-internal-school-access-staff',
      methods: ['PUT'],
      pathPattern: '/members/internal/school-access/staff',
      maxBodyBytes: 2 * 1024,
    },
    {
      ...tablet,
      id: 'members-school-student-lesson',
      methods: ['GET'],
      pathPattern: '/members/school-student/lessons/:lessonId',
    },
    {
      ...tablet,
      id: 'members-school-student-lesson-position',
      methods: ['PUT'],
      pathPattern: '/members/school-student/lessons/:lessonId/position',
      maxBodyBytes: 1024,
      rateLimit: { max: 240, windowMs: 60_000, by: 'principal' },
    },
    {
      ...tablet,
      id: 'members-school-student-lesson-complete',
      methods: ['POST'],
      pathPattern: '/members/school-student/lessons/:lessonId/complete',
      maxBodyBytes: 1024,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      ...tablet,
      id: 'members-school-student-activity-attempt',
      methods: ['POST'],
      pathPattern: '/members/school-student/activities/:activityId/attempt',
      maxBodyBytes: 1024,
      // Conferir quem recebeu no serviço das escolas faz uma ida a mais pela borda.
      timeoutMs: 15_000,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
  ]
}

/**
 * E6: as referências da BNCC de cada aula no editor de curso do Admin. A leitura já passa pelo
 * curinga `members-admin-lessons-read`; gravar troca a lista inteira (`PUT`), só a administração,
 * com trilha. O Members repete o `requireAdmin` e a régua do core.
 */
export function lessonCurriculumRefsGatewayRoutes(transforms: Route['transforms']): Route[] {
  return [
    {
      id: 'members-admin-lesson-curriculum-refs-write',
      methods: ['PUT'],
      pathPattern: '/members/admin/lessons/:id/curriculum-refs',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms,
      maxBodyBytes: 32 * 1024,
      audit: {},
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
  ]
}

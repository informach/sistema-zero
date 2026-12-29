import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH'

/**
 * Trilhas por faixa (T5): a autoria das faixas, das áreas e das marcações de cada curso. A equipe
 * lê; mudar é da administração (o Members confere de novo o papel e a sessão própria). A leitura
 * das faixas e áreas para as telas (`/members/age-bands`) é de qualquer conta ativa, também da
 * sessão do Kids (sem dado de pessoa).
 */
export function bandAuthoringGatewayRoutes(transforms: Route['transforms']): Route[] {
  const team = [...TEAM_ROLES],
    admin = [...TEAM_ADMIN_ROLES]
  const routes: [string, Method, string, string[], number, number][] = [
    ['age-bands-read', 'GET', 'age-bands', team, 120, 0],
    ['age-band-update', 'PATCH', 'age-bands/:band', admin, 30, 4_096],
    // As ferramentas de cada faixa (T8).
    ['age-band-tools-read', 'GET', 'age-band-tools', team, 120, 0],
    ['age-band-tools-update', 'PUT', 'age-bands/:band/tools', admin, 30, 2_048],
    ['learning-area-create', 'POST', 'learning-areas', admin, 30, 2_048],
    ['learning-area-update', 'PATCH', 'learning-areas/:slug', admin, 60, 2_048],
    ['course-band-markings-read', 'GET', 'courses/:id/band-markings', team, 240, 0],
    ['course-band-markings-write', 'PUT', 'courses/:id/band-markings', admin, 60, 4_096],
    // Trilhas por faixa (T6): a matriz e cada trilha (até 80 itens e 8 metas).
    ['band-tracks-read', 'GET', 'band-tracks', team, 120, 0],
    ['band-track-create', 'POST', 'band-tracks', admin, 30, 16_384],
    ['band-track-read', 'GET', 'band-tracks/:id', team, 240, 0],
    ['band-track-update', 'PATCH', 'band-tracks/:id', admin, 60, 16_384],
    // Quem já começou a trilha (lote FE): só leitura, com o piso de privacidade no Members.
    ['band-track-stats', 'GET', 'band-tracks/:id/stats', team, 120, 0],
    // A cobertura da BNCC pelas trilhas de uma faixa (T6c).
    ['band-coverage', 'GET', 'band-coverage/:band', team, 60, 0],
  ]
  const teamRoutes = routes.map<Route>(([id, method, path, roles, limit, maxBodyBytes]) => ({
    id: `members-band-${id}`,
    methods: [method],
    pathPattern: `/members/admin/${path}`,
    service: 'members',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles, statuses: ['active'] },
    transforms,
    rateLimit: { max: limit, windowMs: 60_000, by: 'principal' },
    ...(maxBodyBytes > 0 ? { maxBodyBytes } : {}),
    ...(method !== 'GET' ? { audit: {} } : {}),
  }))
  // As leituras de quem aprende (qualquer conta ativa; a criança pela sessão do perfil).
  const reads = (
    [
      ['age-bands-public', '/members/age-bands', 120],
      ['learner-tracks', '/members/band-tracks', 120],
      ['learner-track', '/members/band-tracks/:id', 240],
    ] as const
  ).map<Route>(([id, pathPattern, max]) => ({
    id: `members-band-${id}`,
    methods: ['GET'],
    pathPattern,
    service: 'members',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms,
    rateLimit: { max, windowMs: 60_000, by: 'principal' },
  }))
  return [...teamRoutes, ...reads]
}

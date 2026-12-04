import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH'

/**
 * Publicação (proposta de melhoria do admin, Lote 8): a esteira de cada conteúdo, a lista de
 * qualificação e quem faz e quem revisa cada curso, trilha ou biblioteca. A equipe lê e trabalha
 * a esteira; escolher autoria e revisão é da administração. O Members confere papel, sessão
 * própria e o nome de quem age de novo. As trilhas editoriais (Lote 9) entram aqui também, com a
 * leitura publicada da vitrine para qualquer conta ativa.
 */
export function editorialGatewayRoutes(transforms: Route['transforms']): Route[] {
  const team = [...TEAM_ROLES],
    admin = [...TEAM_ADMIN_ROLES]
  const routes: [string, Method, string, string[], number, number][] = [
    ['items-read', 'GET', 'editorial/items', team, 120, 0],
    ['item-create', 'POST', 'editorial/items', team, 30, 8_192],
    ['item-read', 'GET', 'editorial/items/:id', team, 240, 0],
    ['item-update', 'PATCH', 'editorial/items/:id', team, 60, 8_192],
    ['item-check', 'PUT', 'editorial/items/:id/checks/:key', team, 120, 2_048],
    ['content-roles-read', 'GET', 'content-roles', team, 240, 0],
    ['content-roles-write', 'PUT', 'content-roles', admin, 30, 8_192],
    // Trilhas editoriais (Lote 9): a equipe lê; montar o que a família vê é da administração.
    ['tracks-read', 'GET', 'editorial/tracks', team, 120, 0],
    ['track-create', 'POST', 'editorial/tracks', admin, 30, 8_192],
    ['track-update', 'PATCH', 'editorial/tracks/:id', admin, 60, 8_192],
    ['track-order', 'PUT', 'editorial/track-order', admin, 30, 16_384],
    ['track-stats', 'GET', 'editorial/tracks/:id/stats', team, 120, 0],
  ]
  const teamRoutes = routes.map<Route>(([id, method, path, roles, limit, maxBodyBytes]) => ({
    id: `members-editorial-${id}`,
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
  // A vitrine das trilhas: qualquer conta ativa lê (só trilhas ativas e cursos publicados).
  const vitrine: Route = {
    id: 'members-editorial-tracks-published',
    methods: ['GET'],
    pathPattern: '/members/tracks',
    service: 'members',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  }
  return [...teamRoutes, vitrine]
}

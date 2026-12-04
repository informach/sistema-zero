import { TEACHING_ROLES, TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH'

/**
 * Publicação (proposta de melhoria do admin, Lote 8): a esteira de cada conteúdo, a lista de
 * qualificação e quem faz e quem revisa cada curso, trilha ou biblioteca. A equipe lê e trabalha
 * a esteira; escolher autoria e revisão é da administração. O Members confere papel, sessão
 * própria e o nome de quem age de novo. As trilhas editoriais (Lote 9) entram aqui também, com a
 * leitura publicada da vitrine para qualquer conta ativa. O professor (Lote 16) alcança a esteira,
 * a triagem das dúvidas, a Saúde, os indicadores de aprendizagem e "Meus cursos": o Members o
 * restringe aos cursos em que ele é autor ou revisor. Criar item, escolher autoria e as trilhas
 * continuam com a equipe.
 */
export function editorialGatewayRoutes(transforms: Route['transforms']): Route[] {
  const team = [...TEAM_ROLES],
    admin = [...TEAM_ADMIN_ROLES],
    teaching = [...TEACHING_ROLES]
  const routes: [string, Method, string, string[], number, number][] = [
    ['items-read', 'GET', 'editorial/items', teaching, 120, 0],
    ['item-create', 'POST', 'editorial/items', team, 30, 8_192],
    ['item-read', 'GET', 'editorial/items/:id', teaching, 240, 0],
    ['item-update', 'PATCH', 'editorial/items/:id', teaching, 60, 8_192],
    ['item-check', 'PUT', 'editorial/items/:id/checks/:key', teaching, 120, 2_048],
    ['content-roles-read', 'GET', 'content-roles', teaching, 240, 0],
    ['content-roles-write', 'PUT', 'content-roles', admin, 30, 8_192],
    // Trilhas editoriais (Lote 9): a equipe lê; montar o que a família vê é da administração.
    ['tracks-read', 'GET', 'editorial/tracks', team, 120, 0],
    ['track-create', 'POST', 'editorial/tracks', admin, 30, 8_192],
    ['track-update', 'PATCH', 'editorial/tracks/:id', admin, 60, 8_192],
    ['track-order', 'PUT', 'editorial/track-order', admin, 30, 16_384],
    ['track-stats', 'GET', 'editorial/tracks/:id/stats', team, 120, 0],
    // Dúvidas das aulas (Lote 10): a triagem é da equipe (agrupar, decidir e criar o item).
    ['lesson-question-lessons', 'GET', 'lesson-questions/lessons', teaching, 120, 0],
    ['lesson-question-lesson', 'GET', 'lesson-questions/lessons/:id', teaching, 240, 0],
    ['lesson-question-group-create', 'POST', 'lesson-question-groups', teaching, 60, 16_384],
    ['lesson-question-group-update', 'PATCH', 'lesson-question-groups/:id', teaching, 60, 16_384],
    [
      'lesson-question-group-decision',
      'POST',
      'lesson-question-groups/:id/decision',
      teaching,
      60,
      1_024,
    ],
    ['lesson-question-group-item', 'POST', 'lesson-question-groups/:id/item', teaching, 30, 1_024],
    // Saúde do curso (Lote 11): leitura da equipe, com o piso de 10 pessoas no Members.
    ['course-health', 'GET', 'course-health/:id', teaching, 120, 0],
    // Indicadores de aprendizagem (Lote 13): números agregados, com o piso de 10 pessoas.
    ['learning-indicators', 'GET', 'indicators/learning', teaching, 60, 0],
    // "Meus cursos" (Lote 16): os cursos em que a pessoa é autora ou revisora.
    ['teaching-courses', 'GET', 'teaching/courses', teaching, 120, 0],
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

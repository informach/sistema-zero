import { TEACHING_ROLES, TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH'

/**
 * Publicação (proposta de melhoria do admin, Lote 8): a esteira de cada conteúdo, a lista de
 * qualificação e quem faz e quem revisa cada curso, trilha ou biblioteca. A equipe lê e trabalha
 * a esteira; escolher autoria e revisão é da administração. O Members confere papel, sessão
 * própria e o nome de quem age de novo. O professor (Lote 16) alcança a esteira, a triagem das
 * dúvidas, a Saúde, os indicadores de aprendizagem e "Meus cursos": o Members o restringe aos
 * cursos em que ele é autor ou revisor. Criar item e escolher autoria continuam com a equipe. As
 * trilhas saíram daqui no lote FE: a autoria delas é a das trilhas por faixa
 * (`band-authoring-routes.ts`).
 */
export function editorialGatewayRoutes(transforms: Route['transforms']): Route[] {
  const team = [...TEAM_ROLES],
    admin = [...TEAM_ADMIN_ROLES],
    teaching = [...TEACHING_ROLES]
  const routes: [string, Method, string, string[], number, number][] = [
    ['ideas-list', 'GET', 'creation-ideas', admin, 120, 0],
    ['ideas-save', 'POST', 'creation-ideas', admin, 60, 16_384],
    ['items-read', 'GET', 'editorial/items', teaching, 120, 0],
    ['item-create', 'POST', 'editorial/items', team, 30, 8_192],
    ['item-read', 'GET', 'editorial/items/:id', teaching, 240, 0],
    ['item-update', 'PATCH', 'editorial/items/:id', teaching, 60, 8_192],
    ['item-check', 'PUT', 'editorial/items/:id/checks/:key', teaching, 120, 2_048],
    ['content-roles-read', 'GET', 'content-roles', teaching, 240, 0],
    ['content-roles-write', 'PUT', 'content-roles', admin, 30, 8_192],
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
    ['pedagogical-indicators', 'GET', 'indicators/pedagogical', teaching, 60, 0],
    ['pedagogical-indicator-contents', 'GET', 'indicators/pedagogical/contents', teaching, 120, 0],
    // "Meus cursos" (Lote 16): os cursos em que a pessoa é autora ou revisora.
    ['teaching-courses', 'GET', 'teaching/courses', teaching, 120, 0],
  ]
  return routes.map<Route>(([id, method, path, roles, limit, maxBodyBytes]) => ({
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
}

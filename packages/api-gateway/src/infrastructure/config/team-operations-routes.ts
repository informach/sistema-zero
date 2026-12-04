import { TEACHING_ROLES, TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/**
 * Operação da equipe no Helpdesk (proposta de melhoria do admin, 03/12/2026): filas da Caixa
 * com dono, substituto e prazo, ausências e "Passar para". A equipe lê, registra a própria
 * ausência e passa itens; o cadastro da equipe e a configuração das filas são da administração. As rotas explícitas vencem o
 * curinga `/helpdesk/*`, e o Helpdesk confere de novo (inclusive a fila de casos protegidos e
 * a ausência de outra pessoa).
 */
export function teamOperationsGatewayRoutes(transforms: Route['transforms']): Route[] {
  const team = [...TEAM_ROLES],
    admin = [...TEAM_ADMIN_ROLES]
  const routes: [string, Method, string, string[], number, number][] = [
    ['members-read', 'GET', 'members', team, 120, 0],
    ['member-upsert', 'PUT', 'members/:userId', admin, 30, 4_096],
    ['queues-read', 'GET', 'queues', team, 120, 0],
    ['queue-update', 'PUT', 'queues/:key', admin, 30, 4_096],
    ['absences-read', 'GET', 'absences', team, 120, 0],
    ['absence-create', 'POST', 'absences', team, 30, 4_096],
    ['absence-delete', 'DELETE', 'absences/:id', team, 30, 0],
    // 300 chaves de até 300 caracteres (o teto do core), com aspas e vírgulas, cabem com folga.
    ['assignments-lookup', 'POST', 'assignments/lookup', team, 240, 100_000],
    ['assignment-save', 'PUT', 'assignments', team, 60, 4_096],
    ['assignment-clear', 'POST', 'assignments/clear', team, 60, 4_096],
    // A cotação do dólar dos custos (Lote 13): a equipe lê, a administração muda.
    ['settings-read', 'GET', 'settings', team, 120, 0],
    ['settings-update', 'PUT', 'settings', admin, 30, 1_024],
    // Revisão da semana (Lote 14): a equipe lê, registra combinados e aprendizados e fecha.
    // Os sinais congelados ao fechar cabem com folga em 16 KB.
    ['weekly-review-read', 'GET', 'weekly-reviews/:week', team, 120, 0],
    ['weekly-agreement-create', 'POST', 'weekly-reviews/:week/agreements', team, 30, 4_096],
    ['weekly-learning-create', 'POST', 'weekly-reviews/:week/learnings', team, 30, 4_096],
    ['weekly-review-close', 'POST', 'weekly-reviews/:week/close', team, 10, 16_384],
    ['weekly-agreement-update', 'PATCH', 'weekly-agreements/:id', team, 60, 1_024],
    // Horas da equipe (Lote 15): a equipe lê e cada pessoa registra as próprias.
    ['own-hours-read', 'GET', 'hours/mine', [...TEACHING_ROLES], 120, 0],
    ['own-hours-save', 'PUT', 'hours/mine/:week', [...TEACHING_ROLES], 30, 2_048],
    ['hours-read', 'GET', 'hours', team, 120, 0],
    ['hours-save', 'PUT', 'hours/:week', team, 30, 2_048],
  ]
  return routes.map<Route>(([id, method, path, roles, limit, maxBodyBytes]) => {
    const write = method !== 'GET' && id !== 'assignments-lookup'
    return {
      id: `helpdesk-team-${id}`,
      methods: [method],
      pathPattern: `/helpdesk/team/${path}`,
      service: 'helpdesk',
      auth:
        id === 'weekly-review-close'
          ? {
              required: true,
              mode: 'all',
              strategies: ['jwt', 'hmac'],
              allowedConsumers: ['admin-bff'],
            }
          : { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles, statuses: ['active'] },
      transforms:
        id === 'weekly-review-close'
          ? [
              ...(transforms ?? []),
              { type: 'header-inject', options: { headers: { 'x-consumer-id': 'admin-bff' } } },
            ]
          : transforms,
      rateLimit: { max: limit, windowMs: 60_000, by: 'principal' },
      ...(maxBodyBytes > 0 ? { maxBodyBytes } : {}),
      ...(write ? { audit: {} } : {}),
    }
  })
}

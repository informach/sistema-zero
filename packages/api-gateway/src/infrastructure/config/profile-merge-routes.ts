import { SUPERADMIN_ONLY } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = GatewayConfigInput['routes'][number]

/** O id da rota que o serviço das escolas chama pela borda (a lista do consumidor `institutions`). */
export const PROFILE_MERGE_CONSUMER_ROUTE_IDS = ['auth-internal-profile-merge-purpose'] as const

/**
 * Lote M do Sistema Zero Escola: a junção do perfil da escola no perfil da família.
 * - O responsável no Família (JWT de conta ativa, sem papel): os candidatos da página do filho,
 *   começar, ler o andamento e consentir. O Auth confere a sessão própria do responsável, a guarda
 *   de agora em cada perfil e o login recente no consentimento. O Kids não alcança: o
 *   `kidsMayAccess` só deixa ao aluno três rotas do `/auth/*`, e nenhuma é esta.
 * - A equipe: só o superadmin desfaz uma junção pronta (com trilha de auditoria).
 * A coorte do bilhete começa pelo próprio resgate (`auth-school-tickets-redeem`).
 */
export function profileMergeGatewayRoutes(transforms: Route['transforms']): Route[] {
  const parent = (id: string, method: 'GET' | 'POST', pathPattern: string, max: number): Route => ({
    id,
    methods: [method],
    pathPattern,
    service: 'auth',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms,
    rateLimit: { max, windowMs: 60_000, by: 'principal' },
    ...(method === 'GET' ? {} : { maxBodyBytes: 32 * 1024 }),
    // A prévia chama os três pares: mais folga que o padrão.
    ...(method === 'POST' ? { timeoutMs: 30_000 } : {}),
  })
  return [
    parent(
      'auth-profile-merge-candidates',
      'GET',
      '/auth/parents/profiles/:id/merge-candidates',
      60,
    ),
    parent('auth-profile-merge-start', 'POST', '/auth/parents/profile-merges', 10),
    // O andamento é lido pela tela de tempos em tempos.
    parent('auth-profile-merge-read', 'GET', '/auth/parents/profile-merges/:runId', 120),
    parent('auth-profile-merge-consent', 'POST', '/auth/parents/profile-merges/:runId/consent', 10),
    {
      id: 'auth-admin-profile-merge-revert-prepare',
      methods: ['POST'],
      pathPattern: '/auth/admin/profile-merges/:runId/revert-cases',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...SUPERADMIN_ONLY], statuses: ['active'] },
      transforms,
      rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 12 * 1024,
      audit: {},
    },
    {
      id: 'auth-admin-profile-merge-revert-read',
      methods: ['GET'],
      pathPattern: '/auth/admin/profile-merges/:runId/revert-cases/:caseId',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...SUPERADMIN_ONLY], statuses: ['active'] },
      transforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'auth-admin-profile-merge-revert',
      methods: ['POST'],
      pathPattern: '/auth/admin/profile-merges/:runId/revert',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...SUPERADMIN_ONLY], statuses: ['active'] },
      transforms,
      rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
      audit: {},
    },
  ]
}

/**
 * O propósito da junção relido pelo serviço das escolas antes de prever, aplicar ou desfazer (HMAC
 * do `institutions`, o token interno do Auth; a rota do Auth recusa qualquer `x-auth-*`). O Members e
 * o Hub chamam o Auth direto. Só entra com o serviço das escolas (`institutionsGatewayRoutes`).
 */
export function profileMergeInstitutionsRoutes(authTransforms: Route['transforms']): Route[] {
  return [
    {
      id: 'auth-internal-profile-merge-purpose',
      methods: ['POST'],
      pathPattern: '/auth/internal/profile-merge-purpose',
      service: 'auth',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['institutions'],
      },
      transforms: authTransforms,
      maxBodyBytes: 1024,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
  ]
}

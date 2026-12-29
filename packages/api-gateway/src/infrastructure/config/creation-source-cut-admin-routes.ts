import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * Virada das criações, lote V7b-admin: a página "Virada das criações" do Admin. Só a administração
 * (superadmin e admin), com a sessão regular dela (o Members exige o SID e a hora do login, que o
 * Gateway repassa). Os passos longos (pré-cópia, classificação, importação e ancoragem) têm 60 s
 * de prazo no Members; aqui o teto é 120 s. O corpo da aplicação leva o selo da prévia, que cresce
 * com os sujeitos da ancoragem (4 MiB, o mesmo teto do Members). A rota privada dos bytes
 * (/members/internal/creation-source-cut/objects) segue fora da borda.
 */
export function creationSourceCutAdminGatewayRoutes(transforms: Route['transforms']): Route[] {
  const base = '/members/admin/creation-source-cut'
  const route = (
    id: string,
    method: 'GET' | 'POST',
    path: string,
    limit: number,
    extra: Partial<Route> = {},
  ): Route => ({
    id: `members-admin-creation-source-cut-${id}`,
    methods: [method],
    pathPattern: `${base}/${path}`,
    service: 'members',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
    transforms,
    rateLimit: { max: limit, windowMs: 60_000, by: 'principal' },
    ...extra,
  })
  return [
    route('inventory', 'GET', 'inventory', 20, { timeoutMs: 60_000 }),
    route('status', 'GET', 'status', 60, { timeoutMs: 30_000 }),
    route('preview', 'POST', 'steps/:step/preview', 30, {
      maxBodyBytes: 1_024,
      audit: {},
      timeoutMs: 120_000,
    }),
    route('apply', 'POST', 'steps/:step/apply', 30, {
      maxBodyBytes: 4_194_304,
      audit: {},
      timeoutMs: 120_000,
    }),
  ]
}

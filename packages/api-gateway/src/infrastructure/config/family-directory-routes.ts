import { TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

/**
 * A família para a equipe (proposta de melhoria do admin, Lote 6): a busca única e a ficha da
 * família no admin. Só leituras, todas da equipe ativa:
 * - Auth: famílias, ficha (responsáveis, crianças, aparelhos) e a família de uma conta;
 * - Members: de onde vem o acesso da família (fontes com a família como beneficiária), com a
 *   mesma sessão regular própria que o estado do perfil exige;
 * - Payments: saldo e movimentos de crédito de uma conta.
 * Cada serviço confere papel e status de novo; nada aqui escreve.
 */
export function familyDirectoryGatewayRoutes(transforms: {
  auth: Route['transforms']
  members: Route['transforms']
  payments: Route['transforms']
}): Route[] {
  const read = (
    id: string,
    pathPattern: string,
    service: 'auth' | 'members' | 'payments',
    max: number,
  ): Route => ({
    id: `family-directory-${id}`,
    methods: ['GET'],
    pathPattern,
    service,
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
    transforms: transforms[service],
    rateLimit: { max, windowMs: 60_000, by: 'principal' },
  })
  return [
    read('search', '/auth/admin/families', 'auth', 120),
    read('detail', '/auth/admin/families/:familyId', 'auth', 120),
    read('of-user', '/auth/admin/users/:id/family', 'auth', 120),
    read('access', '/members/admin/access-rights/families/:familyId', 'members', 120),
    read('credits', '/payments/admin/credits/accounts/:accountId', 'payments', 60),
  ]
}

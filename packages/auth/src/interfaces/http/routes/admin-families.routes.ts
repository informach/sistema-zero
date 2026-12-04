import { FAMILY_DIRECTORY_MAX_LIMIT } from '@sistemazero/core/family-directory'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { Elysia, t } from 'elysia'
import { FamilyNotFoundError } from '../../../domain/family/family-directory.errors'
import type { FamilyDirectoryReader } from '../../../domain/ports/family-directory.port'
import type { UserRole } from '../../../domain/user/user.role'
import { resolveGatewayActor } from '../auth'
import { requireInternalToken } from '../internal-auth'

/** Leitura da equipe (o mesmo público da lista de contas): staff, admin e superadmin. */
const READ_ROLES: readonly UserRole[] = ['superadmin', 'admin', 'staff']
const UUID = t.String({ format: 'uuid' })

/**
 * A família para a equipe (proposta de melhoria do admin, 03/12/2026): a busca única e a ficha
 * da família no admin. Só leitura; o gateway exige equipe ativa e aqui conferimos de novo. A
 * autoridade sobre a família (convites, responsáveis, criança) continua nas rotas da P1-02.
 */
export function adminFamiliesRoutes(deps: {
  reader: FamilyDirectoryReader
  internalToken: string | undefined
  now?: () => Date
}) {
  const now = deps.now ?? (() => new Date())
  const requireTeam = (headers: Record<string, string | undefined>) => {
    requireInternalToken(headers, deps.internalToken)
    const actor = resolveGatewayActor(headers)
    if (!actor) throw new UnauthorizedError('Identidade do gateway ausente')
    if (!READ_ROLES.includes(actor.role))
      throw new ForbiddenError('Sem permissão para esta operação')
    if (actor.status !== 'active') throw new ForbiddenError('Conta sem acesso (status)')
  }
  return (
    new Elysia({ prefix: '/auth/admin' })
      .onBeforeHandle(({ headers, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        requireTeam(headers)
      })
      .get(
        '/families',
        ({ query }) =>
          deps.reader.search({
            q: query.q?.trim() || null,
            limit: Math.min(query.limit ?? 20, FAMILY_DIRECTORY_MAX_LIMIT),
            offset: query.offset ?? 0,
            today: saoPauloDayKey(now()),
          }),
        {
          query: t.Object({
            q: t.Optional(t.String({ maxLength: 120 })),
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: FAMILY_DIRECTORY_MAX_LIMIT })),
            offset: t.Optional(t.Numeric({ minimum: 0, maximum: 100_000 })),
          }),
        },
      )
      .get(
        '/families/:familyId',
        async ({ params }) => {
          const family = await deps.reader.get(params.familyId, saoPauloDayKey(now()))
          if (!family) throw new FamilyNotFoundError()
          return family
        },
        { params: t.Object({ familyId: UUID }) },
      )
      // ⚠️ `:id`, o MESMO nome do `/auth/admin/users/:id` das rotas de contas: o roteador do
      // Elysia recusa dois nomes de parâmetro no mesmo ponto do caminho e o Auth não sobe.
      .get(
        '/users/:id/family',
        async ({ params }) => ({ familyIds: await deps.reader.familiesOfUser(params.id) }),
        { params: t.Object({ id: UUID }) },
      )
  )
}

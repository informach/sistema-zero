import { Elysia } from 'elysia'
import type { ProfileRepository } from '../../../domain/ports/profile-repository.port'
import { BatchGetUsersBody } from '../dtos'
import { requireInternalToken } from '../internal-auth'
/** Rota relativa reutilizada sob /auth/internal; mesmo produtor, token, schema e DTO. */
export function internalProfileIdentitiesRoutes(deps: {
  profiles: Pick<ProfileRepository, 'listActiveByIds'>
  internalToken: string | undefined
}) {
  return new Elysia().post(
    '/profiles/batch',
    async ({ body, headers }) => {
      requireInternalToken(headers, deps.internalToken)
      const found = await deps.profiles.listActiveByIds([...new Set(body.ids)])
      return {
        profiles: found.map((p) => ({
          id: p.id,
          name: p.displayName,
          publicNickname: p.publicNickname,
          publicProfileEnabled: p.publicProfileEnabled,
        })),
      }
    },
    { body: BatchGetUsersBody },
  )
}

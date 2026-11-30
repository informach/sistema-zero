import { Elysia, t } from 'elysia'
import type { ProfileRepository } from '../../../domain/ports/profile-repository.port'
import type { UserRepository } from '../../../domain/ports/user-repository.port'
import { requireInternalToken } from '../internal-auth'

/** One ownership policy for the full Auth server and isolated real-service integrations. */
export function profileOwnershipRoutes(deps: {
  users: Pick<UserRepository, 'listByIds'>
  profiles: Pick<ProfileRepository, 'listActiveByIds'>
  internalToken: string | undefined
}) {
  return new Elysia().post(
    '/profiles/ownership',
    async ({ body, headers, set }) => {
      requireInternalToken(headers, deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      const [account] = await deps.users.listByIds([body.accountId])
      if (account?.status !== 'active') return { valid: false }
      if (body.profileId === null) return { valid: true, name: account.firstName }
      const [profile] = await deps.profiles.listActiveByIds([body.profileId])
      if (!profile || profile.accountUserId !== account.id) return { valid: false }
      return { valid: true, name: profile.displayName, fullName: profile.name }
    },
    {
      body: t.Object({
        accountId: t.String({ format: 'uuid' }),
        profileId: t.Union([t.String({ format: 'uuid' }), t.Null()]),
      }),
    },
  )
}

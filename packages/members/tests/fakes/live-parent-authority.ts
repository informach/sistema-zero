import { LiveParentAuthority } from '../../src/application/live/live-parent-authority'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'

/** Explicit synthetic Auth directory/session/permission sources; no financial relationship infers permission. */
export function liveParentAuthorityFixture(
  clock: () => Date,
  sessions: Map<string, string>,
  guardians: Map<string, Set<string>>,
) {
  const window = () => ({
    checkedAt: clock().toISOString(),
    validUntil: new Date(clock().getTime() + 2000).toISOString(),
  })
  const parent = {
    async read(
      request: Parameters<
        ConstructorParameters<typeof LiveParentAuthority>[0]['parent']['read']
      >[0],
    ) {
      return sessions.get(request.actor.userId) === request.actor.sessionId
        ? {
            state: 'resolved' as const,
            request,
            accountId: request.actor.userId,
            authorizationVersion: 1,
            ...window(),
          }
        : { state: 'denied' as const, request }
    },
  }
  return new LiveParentAuthority({
    clock,
    parent,
    regular: {
      async read(request) {
        return sessions.get(request.actor.userId) === request.actor.sessionId
          ? {
              state: 'resolved' as const,
              request,
              accountId: request.actor.userId,
              role: 'customer' as const,
              userVersion: 1,
              ...window(),
            }
          : { state: 'denied' as const, request }
      },
    },
    guardian: {
      async authorize(request) {
        const allowed =
          sessions.get(request.actor.userId) === request.actor.sessionId &&
          !!guardians.get(request.actor.userId)?.has(request.profileId)
        return {
          ...request,
          allowed,
          authorizationVersion: allowed ? 1 : null,
          validUntil: window().validUntil,
        }
      },
    },
    discovery: {
      async read(request) {
        const scope = await parent.read(request.identity)
        if (scope.state !== 'resolved') return { state: 'denied' as const, request }
        const all = [...(guardians.get(request.identity.actor.userId) ?? [])]
            .sort()
            .filter((id) => !request.page.after || id > request.page.after),
          profileIds = all.slice(0, request.page.limit)
        return {
          state: 'resolved' as const,
          request,
          scope,
          profileIds,
          nextCursor: all.length > request.page.limit ? profileIds.at(-1)! : null,
          ...window(),
        }
      },
    },
  })
}
export function liveParentActor(id: string, sessionId: string, at: Date): LiveActor {
  return {
    id,
    accountId: id,
    name: 'Responsável',
    staff: false,
    subjectKind: 'adult_account',
    sessionKind: 'regular',
    sessionId,
    sessionExpiresAt: new Date(at.getTime() + 3600_000).toISOString(),
  }
}

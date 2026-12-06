import {
  CurrentFamilyAccountAuthority,
  type FamilyAccountActionName,
  type FamilyAccountSessionAuthority,
} from '../../src/server/family-order/account-authority'

/** Dublê explicitamente sintético da fonte Auth; usa o capturador nominal real. */
export function syntheticFamilyAccountSessions(
  clock: () => Date = () => new Date(),
): FamilyAccountSessionAuthority {
  return {
    capture: (actor, action, body) =>
      CurrentFamilyAccountAuthority.capture({
        actor,
        action,
        body,
        clock,
        read: async (request) => ({
          state: 'resolved',
          request,
          accountId: actor.userId,
          role: 'customer',
          userVersion: 1,
          checkedAt: clock().toISOString(),
          validUntil: new Date(clock().getTime() + 2000).toISOString(),
        }),
      }),
  }
}
export function syntheticFamilyAccountAuthority(
  action: FamilyAccountActionName,
  accountId: string,
  body: unknown = {},
  clock: () => Date = () => new Date(),
) {
  return syntheticFamilyAccountSessions(clock).capture(
    {
      userId: accountId,
      sessionId: '70000000-0000-4000-8000-000000000049',
      sessionExpiresAt: new Date(clock().getTime() + 3600000).toISOString(),
    },
    action,
    body,
  )
}

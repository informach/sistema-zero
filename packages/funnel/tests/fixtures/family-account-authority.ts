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
    capture: (actor, action, body, assurance) =>
      CurrentFamilyAccountAuthority.capture({
        actor,
        action,
        body,
        clock,
        ...assurance,
        read: async (request) => {
          // Um relógio só: duas leituras podiam cair em milissegundos diferentes e dar 2001 ms, que o
          // esquema da prova recusa (validade de no máximo 2 s).
          const at = clock().getTime()
          return {
            state: 'resolved',
            request,
            accountId: actor.userId,
            role: 'customer',
            userVersion: 1,
            checkedAt: new Date(at).toISOString(),
            validUntil: new Date(at + 2000).toISOString(),
            ...(request.includeAuthentication
              ? {
                  authentication: {
                    authenticatedAt: new Date(at).toISOString(),
                    passwordSet: false,
                  },
                }
              : {}),
          }
        },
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
    action === 'renewal-cancel' ? { requireRecentAuthentication: true } : undefined,
  )
}

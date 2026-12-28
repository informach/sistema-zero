import {
  CurrentFamilyAccountAuthority,
  type FamilyAccountActionName,
  type FamilyAccountSessionAuthority,
} from '../../src/server/family-order/account-authority'

/**
 * A sessão como o Auth sintético a vê: quantas conferências houve (a captura e cada renovação) e se
 * ela foi revogada depois da captura (as conferências seguintes respondem `denied`).
 */
export type SyntheticAccountSession = { reads: number; revoked: boolean }
export const syntheticAccountSession = (): SyntheticAccountSession => ({
  reads: 0,
  revoked: false,
})

/** Dublê explicitamente sintético da fonte Auth; usa o capturador nominal real. */
export function syntheticFamilyAccountSessions(
  clock: () => Date = () => new Date(),
  session: SyntheticAccountSession = syntheticAccountSession(),
): FamilyAccountSessionAuthority {
  return {
    capture: (actor, action, body) =>
      CurrentFamilyAccountAuthority.capture({
        actor,
        action,
        body,
        clock,
        read: async (request) => {
          session.reads += 1
          if (session.revoked) return { state: 'denied', request }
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
  session?: SyntheticAccountSession,
) {
  return syntheticFamilyAccountSessions(clock, session).capture(
    {
      userId: accountId,
      sessionId: '70000000-0000-4000-8000-000000000049',
      sessionExpiresAt: new Date(clock().getTime() + 3600000).toISOString(),
    },
    action,
    body,
  )
}

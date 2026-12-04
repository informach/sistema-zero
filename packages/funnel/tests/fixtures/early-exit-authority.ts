import {
  CurrentEarlyExitAuthority,
  type EarlyExitAction,
} from '../../src/server/family-order/early-exit-authority'
export const EARLY_EXIT_ADMIN = '70000000-0000-4000-8000-000000000001'
/** Dublê explicitamente sintético da fonte Auth, apenas provas locais do consumidor. */
export function syntheticEarlyExitAuthority(
  action: EarlyExitAction,
  body: unknown,
  clock: () => Date,
  actorId = EARLY_EXIT_ADMIN,
) {
  return CurrentEarlyExitAuthority.capture({
    actor: {
      userId: actorId,
      sessionId: '70000000-0000-4000-8000-000000000002',
      sessionExpiresAt: new Date(clock().getTime() + 3600000).toISOString(),
    },
    action,
    body,
    clock,
    read: async (request) => ({
      state: 'resolved',
      request,
      accountId: actorId,
      role: 'admin',
      userVersion: 1,
      checkedAt: clock().toISOString(),
      validUntil: new Date(clock().getTime() + 2000).toISOString(),
    }),
  })
}

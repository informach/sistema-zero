import type { FamilyOperationsAction } from '../../src/server/family-order/family-operations-authority'
import { CurrentFamilyOperationsAuthority } from '../../src/server/family-order/family-operations-authority'

/** Fonte Auth sintética explícita; usa o capturador nominal real, não prova Auth HTTP. */
export function syntheticRiderReviewAuthority(
  action: FamilyOperationsAction,
  body: unknown,
  clock: () => Date = () => new Date(),
  role: 'staff' | 'admin' = 'admin',
  actorId = '70000000-0000-4000-8000-000000000065',
) {
  return CurrentFamilyOperationsAuthority.capture({
    actor: {
      userId: actorId,
      sessionId: '70000000-0000-4000-8000-000000000066',
      sessionExpiresAt: new Date(clock().getTime() + 3600000).toISOString(),
    },
    action,
    body,
    clock,
    read: async (request) => {
      // Um relógio só: duas leituras podiam cair em milissegundos diferentes e dar 2001 ms, que o
      // esquema da prova recusa (validade de no máximo 2 s).
      const at = clock().getTime()
      return {
        state: 'resolved',
        request,
        accountId: actorId,
        role,
        userVersion: 1,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
        ...(request.includeAuthentication
          ? {
              authentication: {
                authenticatedAt: new Date(at).toISOString(),
                passwordSet: true,
              },
            }
          : {}),
      }
    },
  })
}
/** Apenas para recortes que não usam operações manuais. Falha explicitamente se for chamado. */
export const unusedRiderReviewReceipts = {
  async read(): Promise<never> {
    throw new Error('Recibo manual fora deste recorte de teste.')
  },
}

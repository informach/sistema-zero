import { parseSponsoredGuestNickname } from '../family-identity/sponsored-play-nickname'

/**
 * A sessão do CONVIDADO gratuito do Multiplayer (Etapa 5.4, claim `guest` do access token).
 * O `sub` é o convidado; `accountId` é a conta do responsável que o criou; `nickname` é o apelido
 * montado (bicho, cor e número). Sem e-mail, nome, `pfl`, `kids`, `act`, `desktop`, `sid` ou `inst`.
 * A borda confere a sessão no Auth a cada pedido e só deixa chegar ao próprio perfil, ao convite e
 * à sala (`guestMayAccess` do gateway). Nunca é sessão de outro produto.
 */
export interface GuestSessionClaim {
  readonly sessionId: string
  readonly accountId: string
  readonly nickname: string
}

/**
 * Cabeçalho de IDENTIDADE que a borda injeta a partir da claim `guest` verificada (removido da
 * entrada, como os outros `x-auth-*`). Junto dele vão `x-auth-user-id` (o convidado),
 * `x-auth-account-id` (o responsável) e `x-auth-profile-name` (o apelido).
 */
export const GUEST_IDENTITY_HEADERS = { sessionId: 'x-auth-guest-session-id' } as const

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function parseGuestSessionClaim(value: unknown): GuestSessionClaim | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const claim = value as Record<string, unknown>
  if (Object.keys(claim).length !== 3) return null
  const { sessionId, accountId, nickname } = claim
  if (typeof sessionId !== 'string' || !UUID.test(sessionId)) return null
  if (typeof accountId !== 'string' || !UUID.test(accountId)) return null
  if (parseSponsoredGuestNickname(nickname) === null) return null
  return {
    sessionId: sessionId.toLowerCase(),
    accountId: accountId.toLowerCase(),
    nickname: nickname as string,
  }
}

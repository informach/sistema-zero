import type { GuestSessionClaim } from '@sistemazero/core/security'

/** O que o token do convidado carrega: o convidado (`sub`) e a claim `guest`. */
export interface GuestAccessClaims {
  readonly guestId: string
  readonly guest: GuestSessionClaim
  readonly expiresAt: Date
}

/** Emissão e leitura do token do convidado gratuito (Multiplayer 5.4). */
export interface GuestTokenIssuer {
  issue(input: {
    guestId: string
    guest: GuestSessionClaim
    expiresAt: Date
    now: Date
  }): Promise<{ token: string; expiresAt: Date }>
  /** Só a assinatura e a forma; a sessão viva é conferida no banco por quem chama. */
  verify(token: string): Promise<GuestAccessClaims | null>
}

import {
  type GuardianSessionCarrier,
  type KidsSessionClaim,
  resolveGuardianSessionCarrier,
} from '@sistemazero/core/security'

/**
 * O portador da sessão do responsável e a regra única (`resolveGuardianSessionCarrier`) moram no
 * core, compartilhados com os serviços que recebem os headers do Gateway. Aqui fica só o leitor
 * das claims do JWT, que é do Auth.
 */
export {
  type GuardianSessionCarrier,
  type GuardianSessionCarrierKind,
  type GuardianSessionFacts,
  resolveGuardianSessionCarrier,
} from '@sistemazero/core/security'

/** Portador a partir das claims do access token já verificado. */
export function guardianSessionFromClaims(claims: {
  sid?: string
  authTime?: number
  kids?: KidsSessionClaim
  pfl?: unknown
  act?: unknown
  desktop?: unknown
}): GuardianSessionCarrier | null {
  return resolveGuardianSessionCarrier({
    kidsPresent: claims.kids !== undefined,
    kidsParent: claims.kids?.kind === 'parent' ? claims.kids : null,
    regularSessionId: claims.sid,
    regularAuthenticatedAt: claims.authTime,
    profile: claims.pfl !== undefined,
    impersonation: claims.act !== undefined,
    desktop: claims.desktop !== undefined,
  })
}

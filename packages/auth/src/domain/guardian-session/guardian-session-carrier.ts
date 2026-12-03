import {
  type KidsSessionClaim,
  parseRegularSessionAuthTime,
  parseRegularSessionId,
} from '@sistemazero/core/security'

/**
 * Sessão que PORTA a identidade do responsável. A guarda (o que ele pode fazer por cada
 * criança) continua em `profile_guardians`/`guardian_authorities`/custódia: o portador só
 * prova QUEM está agindo e QUANDO se autenticou.
 *
 * - `kids_parent`: família adulta do Kids (claim `kids.parent`, prazo absoluto de 12 h);
 * - `regular`: sessão regular própria do adulto (família sem contexto, JWT com `sid`).
 */
export type GuardianSessionCarrierKind = 'kids_parent' | 'regular'

export type GuardianSessionCarrier = Readonly<{
  carrier: GuardianSessionCarrierKind
  sessionId: string
  /**
   * Segundos desde a época. `0` = hora desconhecida (família regular sem `authenticated_at`,
   * header ilegível): a sessão continua válida para ler, mas NUNCA conta como login recente.
   */
  authenticatedAt: number
}>

/** Os mesmos fatos, vindos da claim do JWT, dos headers do Gateway ou da família no banco. */
export interface GuardianSessionFacts {
  /** Há contexto Kids de qualquer público (inclusive ilegível)? */
  kidsPresent: boolean
  /** Contexto Kids do RESPONSÁVEL já lido; `null` quando ausente, do aluno ou ilegível. */
  kidsParent: Pick<
    Extract<KidsSessionClaim, { kind: 'parent' }>,
    'sessionId' | 'authenticatedAt'
  > | null
  /** SID da sessão regular (claim `sid`, header do Gateway ou id da família sem contexto). */
  regularSessionId: unknown
  /** Hora da autenticação da sessão regular, em segundos; ausente/ilegível = desconhecida. */
  regularAuthenticatedAt: unknown
  /** Sessão de perfil (claim `pfl`, `x-auth-account-id` ou refresh vivo com perfil ativo). */
  profile: boolean
  /** Sessão de suporte (claim `act`, `x-auth-impersonator-id` ou família de impersonação). */
  impersonation: boolean
  desktop: boolean
}

/**
 * A ÚNICA regra de "esta sessão pode portar o responsável". Todo caminho do Auth (claims,
 * headers do Gateway e leitura da família) passa por aqui: perfil, suporte e desktop nunca
 * portam; contexto Kids só porta quando é do responsável e NUNCA convive com o SID regular.
 */
export function resolveGuardianSessionCarrier(
  facts: GuardianSessionFacts,
): GuardianSessionCarrier | null {
  if (facts.profile || facts.impersonation || facts.desktop) return null
  const hasRegular = facts.regularSessionId !== undefined && facts.regularSessionId !== null
  if (facts.kidsPresent) {
    if (hasRegular || !facts.kidsParent) return null
    return {
      carrier: 'kids_parent',
      sessionId: facts.kidsParent.sessionId,
      authenticatedAt: facts.kidsParent.authenticatedAt,
    }
  }
  const sessionId = parseRegularSessionId(facts.regularSessionId)
  if (!sessionId) return null
  return {
    carrier: 'regular',
    sessionId,
    authenticatedAt: parseRegularSessionAuthTime(facts.regularAuthenticatedAt) ?? 0,
  }
}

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

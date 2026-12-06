import { KIDS_IDENTITY_HEADERS, type KidsSessionClaim } from './kids-session'
import {
  parseRegularSessionAuthTime,
  parseRegularSessionAuthTimeHeader,
  parseRegularSessionId,
  REGULAR_SESSION_AUTH_TIME_HEADER,
  REGULAR_SESSION_HEADER,
} from './regular-session'

/**
 * Sessão que PORTA a identidade do responsável. A guarda (o que ele pode fazer por cada
 * criança) continua no Auth (`profile_guardians`/`guardian_authorities`/custódia): o portador só
 * prova QUEM está agindo e QUANDO se autenticou.
 *
 * - `kids_parent`: família adulta do Kids (claim `kids.parent`, prazo absoluto de 12 h);
 * - `regular`: sessão regular própria do adulto (família sem contexto, JWT com `sid`), a do app
 *   Família.
 */
export type GuardianSessionCarrierKind = 'kids_parent' | 'regular'

export type GuardianSessionCarrier = Readonly<{
  carrier: GuardianSessionCarrierKind
  /** Id da família de refresh no Auth (o `kids.sessionId` ou o `sid` regular). */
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
 * A ÚNICA regra de "esta sessão pode portar o responsável", usada pelo Auth (claims, headers e
 * família no banco) e pelos serviços que recebem os headers do Gateway (members,
 * arquipelago-api): perfil, suporte e desktop nunca portam; contexto Kids só porta quando é do
 * responsável e NUNCA convive com o SID regular.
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

/**
 * Janela do "login recente" do responsável: ações que mudam acesso, cobrança ou dados sensíveis
 * pedem autenticação real (senha, código ou step-up) há no máximo 15 minutos. Régua única do Auth
 * e dos serviços que leem a hora pelos headers do Gateway.
 */
export const GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS = 15 * 60

/** Hora desconhecida (`0`) ou no futuro nunca conta como recente. */
export function isRecentGuardianAuth(authenticatedAtSeconds: number, now = new Date()): boolean {
  const elapsed = Math.floor(now.getTime() / 1000) - authenticatedAtSeconds
  return (
    authenticatedAtSeconds > 0 && elapsed >= -60 && elapsed <= GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS
  )
}

type GatewayHeaders = Readonly<Record<string, string | undefined>>

/**
 * Contexto Kids que o GATEWAY injeta a partir da claim `kids` verificada. `school` é a sessão do
 * crachá no tablet da escola (E5): um aluno sem conta, nunca um adulto.
 */
export type GatewayKidsContext =
  | { kind: 'parent'; authenticatedAt: number }
  | { kind: 'student' }
  | { kind: 'school'; institutionId: string | null }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Lê o contexto Kids dos headers de identidade do Gateway (`x-auth-kids-*`, removidos da entrada
 * como os `x-auth-user-*`; só valem depois da prova do token interno). Ausente = sessão de outro
 * produto (ou suporte). ⚠️ Responsável com hora de login ilegível vale como login ANTIGO (0).
 * ⚠️ Quem recusa um contexto Kids recusa também o `school` (o crachá nunca vale como a conta).
 */
export function gatewayKidsContextFromHeaders(headers: GatewayHeaders): GatewayKidsContext | null {
  const kind = headers[KIDS_IDENTITY_HEADERS.context]?.trim()
  if (kind === 'student') return { kind: 'student' }
  if (kind === 'school') {
    const institutionId = headers[KIDS_IDENTITY_HEADERS.institutionId]?.trim() ?? ''
    return {
      kind: 'school',
      institutionId: UUID.test(institutionId) ? institutionId.toLowerCase() : null,
    }
  }
  if (kind !== 'parent') return null
  const raw = headers[KIDS_IDENTITY_HEADERS.authTime]?.trim() ?? ''
  const authenticatedAt = /^\d{1,12}$/.test(raw) ? Number(raw) : 0
  return { kind: 'parent', authenticatedAt }
}

/**
 * A sessão do RESPONSÁVEL que o Gateway declarou nos headers de identidade: a adulta do Kids
 * (`x-auth-kids-*`) OU a regular própria (`x-auth-regular-session-id` + hora em
 * `x-auth-session-auth-time`), nunca as duas, e nunca perfil, aluno, suporte ou desktop.
 * ⚠️ Só vale depois da prova do token interno, e o header sozinho não prova nada: quem decide
 * é o Auth, que relê a família no banco a cada pedido (guarda, autoridade da família, sessão
 * própria). O `sessionId` do Kids não é validado aqui; quem o usa confere o formato.
 */
export function guardianSessionFromGatewayHeaders(
  headers: GatewayHeaders,
): GuardianSessionCarrier | null {
  const kids = gatewayKidsContextFromHeaders(headers)
  const present = (name: string) => headers[name] !== undefined
  return resolveGuardianSessionCarrier({
    kidsPresent: Object.values(KIDS_IDENTITY_HEADERS).some(present),
    kidsParent:
      kids?.kind === 'parent'
        ? {
            sessionId: headers[KIDS_IDENTITY_HEADERS.sessionId] ?? '',
            authenticatedAt: kids.authenticatedAt,
          }
        : null,
    regularSessionId: headers[REGULAR_SESSION_HEADER],
    regularAuthenticatedAt: parseRegularSessionAuthTimeHeader(
      headers[REGULAR_SESSION_AUTH_TIME_HEADER],
    ),
    profile: present('x-auth-account-id'),
    impersonation: present('x-auth-impersonator-id'),
    desktop: present('x-auth-desktop-device-id'),
  })
}
